import React, { useState } from 'react';
import { doc, serverTimestamp, setDoc, updateDoc, writeBatch } from 'firebase/firestore';
import { AlertCircle, CheckCircle2, Loader2, Play, Target } from 'lucide-react';
import { CAREER_SKILL_TEMPLATES } from '../../data/catalog';
import { analyzeSkillGaps, generateSkillQuiz } from '../../lib/api';
import { createSafeId, db, handleFirestoreError, OperationType } from '../../lib/firebase';
import type {
  AppLanguage,
  DiagnosticQuestion,
  SkillAssessment,
  SkillGapRecommendation,
  UserProfile,
} from '../../types';

interface SkillGapAnalyzerProps {
  profile: UserProfile;
  language: AppLanguage;
  skills: SkillAssessment[];
}

export const SkillGapAnalyzer: React.FC<SkillGapAnalyzerProps> = ({
  profile,
  language,
  skills,
}) => {
  const [selectedTrack, setSelectedTrack] = useState(profile.careerGoal || 'Data Analyst');
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillSelf, setNewSkillSelf] = useState(30);
  const [newSkillRequired, setNewSkillRequired] = useState(80);

  // Diagnostic quiz state
  const [quizQuestions, setQuizQuestions] = useState<DiagnosticQuestion[]>([]);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [loadingQuiz, setLoadingQuiz] = useState(false);

  // Gap analysis state
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisSummary, setAnalysisSummary] = useState('');
  const [recommendations, setRecommendations] = useState<SkillGapRecommendation[]>([]);
  const [error, setError] = useState('');

  const handleLoadTemplateTrack = async (track: string) => {
    setSelectedTrack(track);
    const template = CAREER_SKILL_TEMPLATES[track];
    if (!template) return;
    try {
      const batch = writeBatch(db);
      template.forEach((item) => {
        const alreadyExists = skills.some(
          (s) => s.skillName.toLowerCase() === item.skillName.toLowerCase()
        );
        if (!alreadyExists) {
          const id = createSafeId('skill');
          batch.set(doc(db, 'users', profile.uid, 'skills', id), {
            id,
            ownerId: profile.uid,
            skillName: item.skillName,
            careerTrack: track,
            selfReportedLevel: 25,
            verifiedLevel: 0,
            requiredLevel: item.requiredLevel,
            priority: item.priority,
            evidenceSource: 'self_reported',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      });
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${profile.uid}/skills`);
    }
  };

  const handleAddCustomSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSkillName.trim()) return;
    try {
      const id = createSafeId('skill');
      await setDoc(doc(db, 'users', profile.uid, 'skills', id), {
        id,
        ownerId: profile.uid,
        skillName: newSkillName.trim().slice(0, 80),
        careerTrack: selectedTrack,
        selfReportedLevel: Number(newSkillSelf),
        verifiedLevel: 0,
        requiredLevel: Number(newSkillRequired),
        priority: 'medium',
        evidenceSource: 'self_reported',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setNewSkillName('');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${profile.uid}/skills`);
    }
  };

  const handleSelfReportChange = async (skill: SkillAssessment, val: number) => {
    try {
      await updateDoc(doc(db, 'users', profile.uid, 'skills', skill.id), {
        selfReportedLevel: val,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${profile.uid}/skills/${skill.id}`);
    }
  };

  const handleStartQuiz = async () => {
    if (skills.length === 0) {
      setError('Add or load skills for a career track before running a diagnostic assessment.');
      return;
    }
    setLoadingQuiz(true);
    setError('');
    setQuizSubmitted(false);
    setQuizAnswers({});
    try {
      const res = await generateSkillQuiz({
        careerTrack: selectedTrack,
        skills: skills.slice(0, 6).map((s) => ({ skillName: s.skillName })),
        language,
      });
      setQuizQuestions(res.questions || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start diagnostic assessment.');
    } finally {
      setLoadingQuiz(false);
    }
  };

  const handleSubmitQuiz = async () => {
    setQuizSubmitted(true);
    try {
      const batch = writeBatch(db);
      quizQuestions.forEach((q, idx) => {
        const isCorrect = quizAnswers[idx] === q.correctIndex;
        const matched = skills.find(
          (s) =>
            s.skillName.toLowerCase().includes(q.skillName.toLowerCase()) ||
            q.skillName.toLowerCase().includes(s.skillName.toLowerCase())
        );
        if (matched) {
          const newVerified = isCorrect
            ? Math.min(100, Math.max(matched.verifiedLevel, 75))
            : Math.max(matched.verifiedLevel, 30);
          batch.update(doc(db, 'users', profile.uid, 'skills', matched.id), {
            verifiedLevel: newVerified,
            evidenceSource: 'assessment_verified',
            updatedAt: serverTimestamp(),
          });
        }
      });
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${profile.uid}/skills`);
    }
  };

  const handleAnalyzeGaps = async () => {
    if (skills.length === 0) return;
    setAnalyzing(true);
    setError('');
    try {
      const res = await analyzeSkillGaps({
        careerTrack: selectedTrack,
        skills: skills.map((s) => ({
          skillName: s.skillName,
          selfReportedLevel: s.selfReportedLevel,
          verifiedLevel: s.verifiedLevel,
          requiredLevel: s.requiredLevel,
          evidenceSource: s.evidenceSource,
        })),
        language,
      });
      setAnalysisSummary(res.summary);
      setRecommendations(res.recommendations || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to analyze skill gaps.');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#111827]">Skill Gap Analyzer</h1>
          <p className="text-sm text-slate-600 mt-1">
            Compare self-reported estimates with assessment-verified proficiency against role benchmarks.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={loadingQuiz}
            onClick={() => void handleStartQuiz()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#7057E8] text-white rounded-lg hover:bg-[#5f46d8] whitespace-nowrap shrink-0"
          >
            {loadingQuiz ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
            <span>Take Diagnostic Assessment</span>
          </button>
          <button
            type="button"
            disabled={analyzing || skills.length === 0}
            onClick={() => void handleAnalyzeGaps()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#111827] text-white rounded-lg hover:bg-slate-800 whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            {analyzing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Target className="w-3.5 h-3.5" />}
            <span>Analyze Skill Gaps</span>
          </button>
        </div>
      </div>

      {/* Career Track Selector */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500 mr-1">Load Track Skills:</span>
          {Object.keys(CAREER_SKILL_TEMPLATES).map((track) => (
            <button
              key={track}
              type="button"
              onClick={() => void handleLoadTemplateTrack(track)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                selectedTrack === track
                  ? 'bg-[#111827] text-white border-[#111827]'
                  : 'bg-[#FAFAFE] text-slate-700 border-slate-200 hover:border-slate-300'
              }`}
            >
              {track}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Diagnostic Quiz Panel */}
      {quizQuestions.length > 0 && (
        <div className="bg-white border border-[#7057E8]/40 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-base font-bold text-[#111827]">
                Diagnostic Skill Assessment — {selectedTrack}
              </h2>
              <p className="text-xs text-slate-500">
                Answering updates your assessment-verified skill scores in Firestore.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setQuizQuestions([])}
              className="text-xs text-slate-500 hover:text-slate-800"
            >
              Close Quiz
            </button>
          </div>

          <div className="space-y-5">
            {quizQuestions.map((q, idx) => (
              <div key={idx} className="p-4 bg-[#FAFAFE] border border-slate-200 rounded-lg space-y-3">
                <p className="text-xs font-mono text-[#7057E8]">Skill: {q.skillName}</p>
                <p className="text-sm font-semibold text-[#111827]">
                  {idx + 1}. {q.question}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.options.map((opt, optIdx) => {
                    const chosen = quizAnswers[idx] === optIdx;
                    const isRight = quizSubmitted && optIdx === q.correctIndex;
                    const isWrongChoice = quizSubmitted && chosen && optIdx !== q.correctIndex;
                    return (
                      <button
                        key={optIdx}
                        type="button"
                        disabled={quizSubmitted}
                        onClick={() => setQuizAnswers((prev) => ({ ...prev, [idx]: optIdx }))}
                        className={`text-left px-3 py-2 text-xs rounded-lg border transition-colors ${
                          isRight
                            ? 'bg-emerald-50 border-emerald-400 text-emerald-900 font-medium'
                            : isWrongChoice
                            ? 'bg-red-50 border-red-300 text-red-900'
                            : chosen
                            ? 'bg-[#111827] text-white border-[#111827]'
                            : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {quizSubmitted && (
                  <p className="text-xs text-slate-600 pt-1">
                    <span className="font-semibold text-[#111827]">Explanation:</span>{' '}
                    {q.explanation}
                  </p>
                )}
              </div>
            ))}
          </div>

          {!quizSubmitted ? (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => void handleSubmitQuiz()}
                className="px-5 py-2.5 text-sm font-semibold bg-[#7057E8] text-white rounded-lg hover:bg-[#5f46d8]"
              >
                Submit & Verify Skills
              </button>
            </div>
          ) : (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                Assessment complete! Your verified proficiency scores have been updated below.
              </span>
            </div>
          )}
        </div>
      )}

      {/* Skill Comparison Table & Bars */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-base font-bold text-[#111827]">Skill Proficiency Matrix</h2>
          <div className="flex items-center gap-4 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#4299F5]" /> Self-Reported
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600" /> Assessment-Verified
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#111827]" /> Target Required
            </span>
          </div>
        </div>

        {skills.length === 0 ? (
          <p className="text-sm text-slate-500 py-6 text-center">
            Select a career track above or add a custom skill below to start measuring your gaps.
          </p>
        ) : (
          <div className="space-y-4">
            {skills.map((skill) => {
              const effective =
                skill.evidenceSource === 'assessment_verified'
                  ? skill.verifiedLevel
                  : skill.selfReportedLevel;
              const gap = Math.max(0, skill.requiredLevel - effective);
              return (
                <div key={skill.id} className="p-4 bg-[#FAFAFE] border border-slate-200 rounded-lg">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                    <div>
                      <span className="text-sm font-bold text-[#111827]">{skill.skillName}</span>
                      <span className="ml-2 text-xs text-slate-500">
                        · {skill.evidenceSource === 'assessment_verified' ? 'Assessment-verified' : 'Self-reported only'} · Priority: {skill.priority}
                      </span>
                    </div>
                    <div className="text-xs font-mono tabular-nums text-slate-700">
                      Gap: <span className={gap > 25 ? 'text-red-600 font-semibold' : 'text-slate-900'}>{gap}%</span> (Target {skill.requiredLevel}%)
                    </div>
                  </div>

                  {/* Visual comparison bars */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-3 text-xs">
                      <span className="w-28 text-slate-500">Self-reported</span>
                      <div className="flex-1 h-2 bg-slate-200 rounded overflow-hidden">
                        <div
                          className="h-full bg-[#4299F5]"
                          style={{ width: `${skill.selfReportedLevel}%` }}
                        />
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        value={skill.selfReportedLevel}
                        onChange={(e) => void handleSelfReportChange(skill, Number(e.target.value))}
                        aria-label={`Self-reported proficiency for ${skill.skillName}`}
                        className="w-20 accent-[#4299F5]"
                      />
                      <span className="w-10 text-right font-mono tabular-nums">
                        {skill.selfReportedLevel}%
                      </span>
                    </div>

                    <div className="flex items-center gap-3 text-xs">
                      <span className="w-28 text-slate-500">Verified</span>
                      <div className="flex-1 h-2 bg-slate-200 rounded overflow-hidden">
                        <div
                          className="h-full bg-emerald-600"
                          style={{ width: `${skill.verifiedLevel}%` }}
                        />
                      </div>
                      <span className="w-20 text-right text-slate-400">
                        {skill.evidenceSource === 'assessment_verified' ? 'Quiz' : 'Pending'}
                      </span>
                      <span className="w-10 text-right font-mono tabular-nums">
                        {skill.verifiedLevel}%
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Add Custom Skill */}
        <form onSubmit={handleAddCustomSkill} className="pt-4 border-t border-slate-100 flex flex-wrap gap-3 items-end">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs font-medium text-slate-700 mb-1">Add Custom Skill</label>
            <input
              type="text"
              value={newSkillName}
              onChange={(e) => setNewSkillName(e.target.value)}
              placeholder="e.g., Power BI, Docker, Public Speaking"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div className="w-28">
            <label className="block text-xs font-medium text-slate-700 mb-1">Self %</label>
            <input
              type="number"
              min={0}
              max={100}
              value={newSkillSelf}
              onChange={(e) => setNewSkillSelf(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
            />
          </div>
          <div className="w-28">
            <label className="block text-xs font-medium text-slate-700 mb-1">Target %</label>
            <input
              type="number"
              min={20}
              max={100}
              value={newSkillRequired}
              onChange={(e) => setNewSkillRequired(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 text-sm font-medium bg-[#111827] text-white rounded-lg hover:bg-slate-800"
          >
            Add Skill
          </button>
        </form>
      </div>

      {/* AI Gap Analysis Recommendations */}
      {recommendations.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div>
            <h2 className="text-base font-bold text-[#111827]">Prioritized Gap Action Plan</h2>
            <p className="text-sm text-slate-600 mt-1">{analysisSummary}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {recommendations.map((rec, i) => (
              <div key={i} className="p-4 bg-[#FAFAFE] border border-slate-200 rounded-lg space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-[#111827]">{rec.skillName}</span>
                  <span className="text-xs font-mono text-slate-600">
                    Gap: {rec.gapPoints}% · {rec.priority}
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{rec.explanation}</p>
                <p className="text-xs text-[#111827]">
                  <span className="font-semibold">Practice Exercise:</span> {rec.recommendedExercise}
                </p>
                <p className="text-xs text-[#7057E8]">
                  Suggested Resource: {rec.suggestedResourceType}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
