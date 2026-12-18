import React, { useState } from 'react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FileText,
  FolderKanban,
  Loader2,
  Upload,
} from 'lucide-react';
import { PROJECT_LAB_BRIEFS, type ProjectBrief } from '../../data/catalog';
import { evaluateProjectSubmission } from '../../lib/api';
import {
  createSafeId,
  db,
  handleFirestoreError,
  isSafeHttpUrl,
  OperationType,
} from '../../lib/firebase';
import type {
  AppLanguage,
  ProjectFeedbackResult,
  ProjectSubmission,
  UserProfile,
} from '../../types';

interface PracticeProjectLabProps {
  profile: UserProfile;
  language: AppLanguage;
  submissions: ProjectSubmission[];
}

const CATEGORIES = [
  'All',
  'Coding Challenges',
  'Mini-Projects',
  'Real-World Case Studies',
  'Communication Exercises',
  'Aptitude Challenges',
  'Portfolio Projects',
];

export const PracticeProjectLab: React.FC<PracticeProjectLabProps> = ({
  profile,
  language,
  submissions,
}) => {
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [selectedBrief, setSelectedBrief] = useState<ProjectBrief>(PROJECT_LAB_BRIEFS[0]);
  const [customTitle, setCustomTitle] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [summary, setSummary] = useState('');
  const [deliverablesNotes, setDeliverablesNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState<ProjectFeedbackResult | null>(null);

  const visibleBriefs =
    categoryFilter === 'All'
      ? PROJECT_LAB_BRIEFS
      : PROJECT_LAB_BRIEFS.filter((b) => b.category === categoryFilter);

  const handleSelectBrief = (brief: ProjectBrief) => {
    setSelectedBrief(brief);
    setCustomTitle('');
    setFeedback(null);
    setError('');
  };

  const handleFileAttach = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 200_000) {
      setError('Please upload a text, markdown, or code file under 200 KB.');
      return;
    }
    const text = await file.text();
    setDeliverablesNotes((prev) =>
      `${prev ? prev + '\n\n' : ''}[Attached ${file.name}]\n${text.slice(0, 2200)}`.slice(0, 3000)
    );
  };

  const handleSubmitEvidence = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const title = (customTitle.trim() || selectedBrief.title).slice(0, 160);
    if (githubUrl.trim() && !isSafeHttpUrl(githubUrl.trim())) {
      setError('GitHub URL must start with http:// or https://');
      return;
    }
    if (!summary.trim() && !deliverablesNotes.trim()) {
      setError('Describe what you built or attach deliverable notes before requesting rubric feedback.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await evaluateProjectSubmission({
        projectTitle: title,
        category: selectedBrief.category,
        careerTrack: selectedBrief.careerTrack,
        rubricCriteria: selectedBrief.rubricCriteria,
        summary: summary.trim(),
        githubUrl: githubUrl.trim(),
        deliverablesNotes: deliverablesNotes.trim(),
        language,
      });

      setFeedback(result);

      const id = createSafeId('proj');
      await setDoc(doc(db, 'users', profile.uid, 'projects', id), {
        id,
        ownerId: profile.uid,
        title,
        category: selectedBrief.category,
        careerTrack: selectedBrief.careerTrack,
        summary: summary.trim().slice(0, 2000),
        githubUrl: githubUrl.trim().slice(0, 400),
        deliverablesNotes: deliverablesNotes.trim().slice(0, 3000),
        aiFeedback: JSON.stringify(result).slice(0, 6000),
        status: 'reviewed',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      if (err instanceof Error && err.message.startsWith('{')) {
        handleFirestoreError(err, OperationType.CREATE, `users/${profile.uid}/projects`);
      } else {
        setError(err instanceof Error ? err.message : 'Unable to evaluate project evidence.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#111827]">Practice & Project Lab</h1>
        <p className="text-sm text-slate-600 mt-1">
          Apply concepts to real-world briefs, submit evidence, and receive rubric-based AI feedback.
        </p>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 rounded-lg w-fit">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              categoryFilter === cat
                ? 'bg-white text-[#111827] shadow-xs'
                : 'text-slate-600 hover:text-[#111827]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Project Brief Selector */}
        <div className="lg:col-span-5 space-y-3">
          {visibleBriefs.map((brief) => {
            const active = selectedBrief.id === brief.id;
            return (
              <button
                key={brief.id}
                type="button"
                onClick={() => handleSelectBrief(brief)}
                className={`w-full text-left bg-white border rounded-xl p-4 transition-colors ${
                  active
                    ? 'border-[#7057E8] ring-2 ring-[#7057E8]/15'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                  <span>{brief.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{brief.careerTrack}</span>
                </div>
                <h3 className="text-sm font-bold text-[#111827]">{brief.title}</h3>
                <p className="text-xs text-slate-600 mt-1 line-clamp-2">{brief.problemStatement}</p>
              </button>
            );
          })}

          {/* Saved Submissions History */}
          {submissions.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5">
              <h3 className="text-xs font-semibold text-[#111827]">Your Submitted Projects</h3>
              {submissions.map((sub) => (
                <div
                  key={sub.id}
                  className="p-3 bg-[#FAFAFE] border border-slate-200 rounded-lg flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#111827] truncate">{sub.title}</p>
                    <p className="text-xs text-slate-500">{sub.careerTrack} · AI rubric reviewed</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {isSafeHttpUrl(sub.githubUrl) && (
                      <a
                        href={sub.githubUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-slate-500 hover:text-[#111827]"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                    {sub.aiFeedback && (
                      <button
                        type="button"
                        onClick={() => {
                          try {
                            setFeedback(JSON.parse(sub.aiFeedback!) as ProjectFeedbackResult);
                          } catch {
                            // ignore malformed
                          }
                        }}
                        className="text-xs text-[#7057E8] hover:underline"
                      >
                        View Feedback
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Brief Details + Submission Workspace */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div className="pb-4 border-b border-slate-100">
            <p className="text-xs font-mono text-[#7057E8] mb-1">
              {selectedBrief.category} · {selectedBrief.careerTrack}
            </p>
            <h2 className="text-lg font-bold text-[#111827]">{selectedBrief.title}</h2>
            <p className="text-sm text-slate-700 mt-2 leading-relaxed">
              {selectedBrief.problemStatement}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 bg-[#FAFAFE] border border-slate-200 rounded-lg">
              <h3 className="font-semibold text-[#111827] mb-2">Objectives</h3>
              <ul className="space-y-1 text-slate-700 list-disc pl-4">
                {selectedBrief.objectives.map((o, i) => (
                  <li key={i}>{o}</li>
                ))}
              </ul>
            </div>
            <div className="p-4 bg-[#FAFAFE] border border-slate-200 rounded-lg">
              <h3 className="font-semibold text-[#111827] mb-2">Instructions</h3>
              <ol className="space-y-1 text-slate-700 list-decimal pl-4">
                {selectedBrief.instructions.map((ins, i) => (
                  <li key={i}>{ins}</li>
                ))}
              </ol>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <h3 className="font-semibold text-slate-500 mb-1.5">Expected Deliverables</h3>
              <ul className="space-y-1 text-slate-700 list-disc pl-4">
                {selectedBrief.expectedDeliverables.map((d, i) => (
                  <li key={i}>{d}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="font-semibold text-slate-500 mb-1.5">Evaluation Rubric</h3>
              <ul className="space-y-1 text-slate-700 list-disc pl-4">
                {selectedBrief.rubricCriteria.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Evidence Submission Form */}
          <form onSubmit={handleSubmitEvidence} className="pt-5 border-t border-slate-200 space-y-4">
            <h3 className="text-sm font-bold text-[#111827] flex items-center gap-2">
              <FolderKanban className="w-4 h-4 text-[#7057E8]" />
              <span>Submit Your Work for Rubric Feedback</span>
            </h3>

            {error && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Project Title Override (optional)
                </label>
                <input
                  type="text"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder={selectedBrief.title}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  GitHub / Demo URL
                </label>
                <input
                  type="url"
                  value={githubUrl}
                  onChange={(e) => setGithubUrl(e.target.value)}
                  placeholder="https://github.com/username/repo"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Project Summary & Approach *
              </label>
              <textarea
                rows={3}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Explain what you built, tools used, challenges solved, and test results..."
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-slate-700">
                  Deliverables / README / Code Notes
                </label>
                <label className="inline-flex items-center gap-1 text-xs text-[#7057E8] hover:underline cursor-pointer">
                  <Upload className="w-3 h-3" />
                  <span>Attach .txt/.md/.sql/.json</span>
                  <input
                    type="file"
                    accept=".txt,.md,.sql,.json,.csv,.py,.ts,.js"
                    onChange={(e) => void handleFileAttach(e)}
                    className="hidden"
                  />
                </label>
              </div>
              <textarea
                rows={3}
                value={deliverablesNotes}
                onChange={(e) => setDeliverablesNotes(e.target.value)}
                placeholder="Paste schema, SQL queries, README snippets, or peer usability findings..."
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold bg-[#111827] text-white rounded-lg hover:bg-slate-800 disabled:opacity-60"
              >
                {submitting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <FileText className="w-3.5 h-3.5" />
                )}
                <span>Submit & Get Rubric Review</span>
              </button>
            </div>
          </form>

          {/* AI Rubric Feedback Output */}
          {feedback && (
            <div className="pt-5 border-t border-slate-200 space-y-4">
              <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
                {feedback.reviewDisclaimer}
              </div>

              <div>
                <h4 className="text-sm font-bold text-[#111827] mb-1">Overall Assessment</h4>
                <p className="text-xs text-slate-700 leading-relaxed">{feedback.overallSummary}</p>
              </div>

              <div className="space-y-2">
                <h4 className="text-xs font-semibold text-slate-500">Rubric Breakdown</h4>
                {feedback.rubricBreakdown.map((item, idx) => (
                  <div key={idx} className="p-3 bg-[#FAFAFE] border border-slate-200 rounded-lg text-xs">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-semibold text-[#111827]">{item.criterion}</span>
                      <span className="font-mono text-[#7057E8]">{item.rating}</span>
                    </div>
                    <p className="text-slate-600">{item.observation}</p>
                    <p className="text-slate-800 mt-1">
                      <span className="font-medium">Next step:</span> {item.nextStep}
                    </p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 border border-emerald-200 bg-emerald-50/40 rounded-lg">
                  <p className="font-semibold text-emerald-900 mb-1 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Strengths
                  </p>
                  <ul className="list-disc pl-4 space-y-1 text-emerald-900">
                    {feedback.strengths.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>
                <div className="p-3 border border-slate-200 bg-slate-50 rounded-lg">
                  <p className="font-semibold text-slate-900 mb-1">Suggested Improvements</p>
                  <ul className="list-disc pl-4 space-y-1 text-slate-700">
                    {feedback.improvements.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="p-3.5 bg-[#F5F3FF] border border-[#7057E8]/25 rounded-lg text-xs">
                <p className="font-semibold text-[#7057E8] mb-1">Suggested Portfolio Bullet</p>
                <p className="text-[#111827]">{feedback.portfolioBullet}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
