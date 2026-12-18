import React, { useState } from 'react';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { AlertCircle, CheckCircle2, Compass, Loader2 } from 'lucide-react';
import { generateCareerCompass } from '../../lib/api';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import type { AppLanguage, CareerCompassResponse, UserProfile } from '../../types';

interface CareerCompassProps {
  profile: UserProfile;
  language: AppLanguage;
  onProfileUpdated: (updated: UserProfile) => void;
}

const EXAMPLE_PROMPTS = [
  'I want to become a software developer',
  'I want to enter data analytics',
  'I want to become an AI engineer',
  'I want to work in cybersecurity',
  'I want to become a UI/UX designer',
];

export const CareerCompass: React.FC<CareerCompassProps> = ({
  profile,
  language,
  onProfileUpdated,
}) => {
  const [interests, setInterests] = useState(
    profile.careerGoal ? `I want to become a ${profile.careerGoal}` : ''
  );
  const [unsureMode, setUnsureMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<CareerCompassResponse | null>(null);
  const [savedNotice, setSavedNotice] = useState('');

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!interests.trim()) {
      setError('Enter your career interest, curiosity, or target role.');
      return;
    }
    setLoading(true);
    setError('');
    setSavedNotice('');
    try {
      const background = [profile.degree, profile.branch, profile.academicYear, profile.skillLevel]
        .filter(Boolean)
        .join(', ');
      const data = await generateCareerCompass({
        interests: interests.trim(),
        currentBackground: background,
        unsureMode,
        language,
      });
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate career guidance.');
    } finally {
      setLoading(false);
    }
  };

  const handleAdoptGoal = async (roleTitle: string) => {
    try {
      const cleanGoal = roleTitle.trim().slice(0, 120);
      await updateDoc(doc(db, 'users', profile.uid), {
        careerGoal: cleanGoal,
        updatedAt: serverTimestamp(),
      });
      onProfileUpdated({ ...profile, careerGoal: cleanGoal });
      setSavedNotice(`Updated your career goal to "${cleanGoal}".`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${profile.uid}`);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#111827]">Career Compass</h1>
        <p className="text-sm text-slate-600 mt-1">
          Explore realistic technical expectations, prerequisites, learning sequence, projects, and alternative paths.
        </p>
      </div>

      <form onSubmit={handleAnalyze} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap gap-2">
          {EXAMPLE_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => setInterests(prompt)}
              className="px-3 py-1.5 text-xs bg-[#FAFAFE] border border-slate-200 rounded-lg text-slate-700 hover:border-[#7057E8]"
            >
              {prompt}
            </button>
          ))}
        </div>

        <textarea
          rows={2}
          value={interests}
          onChange={(e) => setInterests(e.target.value)}
          placeholder="Describe what excites you or the role you want to explore..."
          className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#7057E8]"
        />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={unsureMode}
              onChange={(e) => setUnsureMode(e.target.checked)}
              className="rounded border-slate-300 accent-[#7057E8]"
            />
            <span>I&apos;m unsure — prioritize comparing multiple career suggestions</span>
          </label>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-[#111827] text-white rounded-lg hover:bg-slate-800 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Compass className="w-4 h-4" />}
            <span>Explore Career Path</span>
          </button>
        </div>
      </form>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {savedNotice && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{savedNotice}</span>
        </div>
      )}

      {result && (
        <div className="space-y-6">
          <div className="p-3.5 rounded-lg bg-slate-100 border border-slate-200 text-xs text-slate-700">
            {result.disclaimer}
          </div>

          {/* Primary Career Breakdown */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <p className="text-xs font-mono text-[#7057E8] mb-1">Primary Career Exploration</p>
                <h2 className="text-xl font-bold text-[#111827]">{result.primaryRole.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => void handleAdoptGoal(result.primaryRole.title)}
                className="px-4 py-2 text-xs font-semibold bg-[#7057E8] text-white rounded-lg hover:bg-[#5f46d8] whitespace-nowrap shrink-0"
              >
                Set as My Career Goal
              </button>
            </div>

            <p className="text-sm text-slate-700 leading-relaxed">{result.primaryRole.explanation}</p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 bg-[#FAFAFE] border border-slate-200 rounded-lg">
                <h3 className="text-xs font-semibold text-[#111827] mb-2">Required Technical Skills</h3>
                <ul className="space-y-1 text-xs text-slate-700 list-disc pl-4">
                  {result.primaryRole.technicalSkills.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
              <div className="p-4 bg-[#FAFAFE] border border-slate-200 rounded-lg">
                <h3 className="text-xs font-semibold text-[#111827] mb-2">Required Soft Skills</h3>
                <ul className="space-y-1 text-xs text-slate-700 list-disc pl-4">
                  {result.primaryRole.softSkills.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
              <div className="p-4 bg-[#FAFAFE] border border-slate-200 rounded-lg">
                <h3 className="text-xs font-semibold text-[#111827] mb-2">Beginner Prerequisites</h3>
                <ul className="space-y-1 text-xs text-slate-700 list-disc pl-4">
                  {result.primaryRole.beginnerPrerequisites.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
              <div className="p-4 bg-[#FAFAFE] border border-slate-200 rounded-lg">
                <h3 className="text-xs font-semibold text-[#111827] mb-2">Recommended Tools</h3>
                <ul className="space-y-1 text-xs text-slate-700 list-disc pl-4">
                  {result.primaryRole.recommendedTools.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-500 mb-1">Industry Expectations</h3>
              <p className="text-sm text-slate-700 leading-relaxed">
                {result.primaryRole.industryExpectations}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="text-xs font-semibold text-slate-500 mb-2">Learning Sequence</h3>
                <ol className="space-y-1.5 text-xs text-slate-700 list-decimal pl-5">
                  {result.primaryRole.learningSequence.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ol>
              </div>
              <div>
                <h3 className="text-xs font-semibold text-slate-500 mb-2">Suggested Projects</h3>
                <ul className="space-y-1.5 text-xs text-slate-700 list-disc pl-4">
                  {result.primaryRole.suggestedProjects.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-100">
              <div>
                <h3 className="text-xs font-semibold text-slate-500 mb-2">Career Progression</h3>
                <ul className="space-y-1 text-xs text-slate-700 list-disc pl-4">
                  {result.primaryRole.careerProgression.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="text-xs font-semibold text-slate-500 mb-2">Interview Preparation</h3>
                <ul className="space-y-1 text-xs text-slate-700 list-disc pl-4">
                  {result.primaryRole.interviewPrep.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Alternative Suggestions */}
          <div>
            <h2 className="text-base font-bold text-[#111827] mb-3">
              Alternative Career Paths Worth Comparing
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {result.alternativeCareers.map((alt, i) => (
                <div
                  key={i}
                  className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between"
                >
                  <div>
                    <p className="text-xs font-mono text-slate-500 mb-1">Entry: {alt.entryRole}</p>
                    <h3 className="text-base font-bold text-[#111827] mb-2">{alt.title}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed mb-3">{alt.whyItFits}</p>
                    <p className="text-xs text-slate-500">
                      Key skills: {alt.keySkills.join(' · ')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleAdoptGoal(alt.title)}
                    className="mt-4 w-full py-2 text-xs font-medium border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50"
                  >
                    Switch Goal to {alt.title}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
