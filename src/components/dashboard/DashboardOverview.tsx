import React, { useState } from 'react';
import { doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import {
  BookMarked,
  CalendarCheck,
  Check,
  CheckCircle2,
  Compass,
  Layers,
  Plus,
  Radar,
  Target,
} from 'lucide-react';
import { createSafeId, db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { t } from '../../lib/i18n';
import type {
  AppLanguage,
  DailyTask,
  LearningResource,
  OpportunityTracker,
  ProjectSubmission,
  PublicPortfolio,
  RoadmapWeek,
  SkillAssessment,
  UserProfile,
} from '../../types';

export type WorkspaceTab =
  | 'dashboard'
  | 'resources'
  | 'compass'
  | 'skills'
  | 'roadmap'
  | 'projects'
  | 'opportunities'
  | 'portfolio'
  | 'mentor'
  | 'community'
  | 'profile'
  | 'admin';

interface DashboardOverviewProps {
  profile: UserProfile;
  language: AppLanguage;
  resources: LearningResource[];
  skills: SkillAssessment[];
  roadmapWeeks: RoadmapWeek[];
  dailyTasks: DailyTask[];
  projects: ProjectSubmission[];
  trackers: OpportunityTracker[];
  portfolio: PublicPortfolio | null;
  onNavigate: (tab: WorkspaceTab) => void;
}

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({
  profile,
  language,
  resources,
  skills,
  roadmapWeeks,
  dailyTasks,
  projects,
  trackers,
  portfolio,
  onNavigate,
}) => {
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskMinutes, setNewTaskMinutes] = useState(30);
  const [addingTask, setAddingTask] = useState(false);

  const completedTasks = dailyTasks.filter((task) => task.completed).length;
  const activePlans = roadmapWeeks.filter((w) => w.status === 'in_progress' || w.status === 'planned').length;
  const completedWeeks = roadmapWeeks.filter((w) => w.status === 'completed').length;
  const completedProjects = projects.filter((p) => p.status === 'submitted' || p.status === 'reviewed').length;
  const verifiedSkillsCount = skills.filter((s) => s.evidenceSource === 'assessment_verified').length;

  const roadmapPct =
    roadmapWeeks.length > 0 ? Math.round((completedWeeks / roadmapWeeks.length) * 100) : 0;

  // Journey milestones connected strictly to live application state
  const journeySteps = [
    { label: 'Career Selected', done: Boolean(profile.careerGoal) },
    { label: 'Skills Assessed', done: verifiedSkillsCount > 0 },
    { label: 'Resources Explored', done: resources.length > 0 },
    {
      label: 'Learning Started',
      done:
        resources.some((r) => r.status === 'in_progress' || r.status === 'completed') ||
        completedTasks > 0 ||
        completedWeeks > 0,
    },
    { label: 'Projects Completed', done: completedProjects > 0 },
    { label: 'Portfolio Developed', done: Boolean(portfolio?.slug) },
  ];

  // Computed weekly bar series from actual completed activity
  const totalMinutesLogged = dailyTasks
    .filter((d) => d.completed)
    .reduce((acc, item) => acc + item.estimatedMinutes, 0);

  const avgVerifiedSkill =
    skills.length > 0
      ? Math.round(skills.reduce((sum, s) => sum + s.verifiedLevel, 0) / skills.length)
      : 0;
  const avgSelfSkill =
    skills.length > 0
      ? Math.round(skills.reduce((sum, s) => sum + s.selfReportedLevel, 0) / skills.length)
      : 0;

  const handleToggleTask = async (task: DailyTask) => {
    try {
      await updateDoc(doc(db, 'users', profile.uid, 'dailyTasks', task.id), {
        completed: !task.completed,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${profile.uid}/dailyTasks/${task.id}`);
    }
  };

  const handleAddQuickTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    setAddingTask(true);
    try {
      const taskId = createSafeId('task');
      await setDoc(doc(db, 'users', profile.uid, 'dailyTasks', taskId), {
        id: taskId,
        ownerId: profile.uid,
        title: newTaskTitle.trim().slice(0, 140),
        description: `Focused study block toward ${profile.careerGoal || 'career readiness'}.`,
        estimatedMinutes: Math.min(Math.max(Number(newTaskMinutes) || 30, 10), 240),
        relatedResource: resources[0]?.title || 'Personal Roadmap',
        completed: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setNewTaskTitle('');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${profile.uid}/dailyTasks`);
    } finally {
      setAddingTask(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Welcome Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#111827] tracking-tight">
            {t(language, 'welcomeBack')}, {profile.displayName}!
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {profile.collegeName ? `${profile.collegeName} · ` : ''}
            Target Track: <span className="font-medium text-[#111827]">{profile.careerGoal || 'Undecided'}</span>
            {' · '}
            <span className="font-mono tabular-nums">{profile.dailyMinutes || 60} min/day</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('resources')}
            className="px-3.5 py-2 text-xs font-medium bg-[#7057E8] text-white rounded-lg hover:bg-[#5f46d8] transition-colors whitespace-nowrap shrink-0"
          >
            + Add Resource
          </button>
          <button
            type="button"
            onClick={() => onNavigate('roadmap')}
            className="px-3.5 py-2 text-xs font-medium bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            Open Roadmap
          </button>
        </div>
      </div>

      {/* 6 Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('compass')}
          className="text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-[#7057E8]/40 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
            <span>Current Career Goal</span>
            <Compass className="w-4 h-4 text-[#7057E8]" />
          </div>
          <p className="text-lg font-bold text-[#111827] truncate">
            {profile.careerGoal || 'Not Selected Yet'}
          </p>
          <p className="text-xs text-slate-500 mt-1">Click to refine in Career Compass</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('skills')}
          className="text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-[#7057E8]/40 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
            <span>Skills Being Developed</span>
            <Target className="w-4 h-4 text-[#4299F5]" />
          </div>
          <p className="text-2xl font-bold text-[#111827] font-mono tabular-nums">{skills.length}</p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {verifiedSkillsCount} assessment-verified
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('roadmap')}
          className="text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-[#7057E8]/40 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
            <span>Active Learning Plans</span>
            <Layers className="w-4 h-4 text-[#7057E8]" />
          </div>
          <p className="text-2xl font-bold text-[#111827] font-mono tabular-nums">{activePlans}</p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {completedWeeks} of {roadmapWeeks.length} weeks done
          </p>
        </button>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
            <span>Completed Tasks</span>
            <CalendarCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-[#111827] font-mono tabular-nums">
            {completedTasks} / {dailyTasks.length}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {totalMinutesLogged} mins logged today
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('resources')}
          className="text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-[#7057E8]/40 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
            <span>Saved Resources</span>
            <BookMarked className="w-4 h-4 text-[#4299F5]" />
          </div>
          <p className="text-2xl font-bold text-[#111827] font-mono tabular-nums">
            {resources.length}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {resources.filter((r) => r.status === 'completed').length} completed
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('opportunities')}
          className="text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-[#7057E8]/40 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
            <span>Tracked Opportunities</span>
            <Radar className="w-4 h-4 text-[#7057E8]" />
          </div>
          <p className="text-2xl font-bold text-[#111827] font-mono tabular-nums">
            {trackers.length}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {trackers.filter((tItem) => tItem.status === 'applied').length} applications submitted
          </p>
        </button>
      </div>

      {/* My Career Journey Timeline */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-base font-bold text-[#111827]">{t(language, 'journeyTitle')}</h2>
            <p className="text-xs text-slate-500">
              Milestones automatically advance as you complete assessments, resources, and projects.
            </p>
          </div>
          <span className="text-xs font-mono text-[#7057E8] tabular-nums">
            {journeySteps.filter((s) => s.done).length} / {journeySteps.length} Complete
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {journeySteps.map((step, idx) => (
            <div
              key={step.label}
              className={`p-3.5 rounded-lg border ${
                step.done
                  ? 'bg-emerald-50/60 border-emerald-200'
                  : 'bg-[#FAFAFE] border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-mono text-slate-500">0{idx + 1}</span>
                {step.done ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                ) : (
                  <span className="w-3.5 h-3.5 rounded-full border border-slate-300" />
                )}
              </div>
              <p className="text-xs font-semibold text-[#111827] leading-snug">{step.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Today's Action Plan + Progress Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Today's Action Plan */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-[#111827]">
                {t(language, 'todayTasksTitle')}
              </h2>
              <p className="text-xs text-slate-500">
                Daily steps synced with your learning roadmap.
              </p>
            </div>
            {roadmapWeeks.length === 0 && (
              <button
                type="button"
                onClick={() => onNavigate('roadmap')}
                className="text-xs font-medium text-[#7057E8] hover:underline"
              >
                Generate Roadmap Tasks →
              </button>
            )}
          </div>

          <form onSubmit={handleAddQuickTask} className="flex items-center gap-2 mb-4">
            <input
              type="text"
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder="Add a focused study task for today..."
              className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#7057E8]"
            />
            <input
              type="number"
              min={10}
              max={240}
              value={newTaskMinutes}
              onChange={(e) => setNewTaskMinutes(Number(e.target.value))}
              aria-label="Estimated minutes"
              className="w-20 px-2.5 py-2 text-sm font-mono border border-slate-300 rounded-lg"
            />
            <button
              type="submit"
              disabled={addingTask}
              className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-medium bg-[#111827] text-white rounded-lg hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </form>

          {dailyTasks.length === 0 ? (
            <div className="py-10 text-center border border-dashed border-slate-200 rounded-lg">
              <p className="text-sm font-medium text-slate-700 mb-1">No daily tasks scheduled yet</p>
              <p className="text-xs text-slate-500 mb-4">
                Add a task above or generate a personalized roadmap to populate daily steps.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('roadmap')}
                className="px-4 py-2 text-xs font-medium bg-[#7057E8] text-white rounded-lg hover:bg-[#5f46d8]"
              >
                Build My Roadmap
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {dailyTasks.map((task) => (
                <div key={task.id} className="py-3.5 flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0">
                    <input
                      type="checkbox"
                      checked={task.completed}
                      onChange={() => void handleToggleTask(task)}
                      aria-label={`Mark ${task.title} as completed`}
                      className="mt-1 h-4 w-4 rounded border-slate-300 accent-[#7057E8] cursor-pointer"
                    />
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-medium ${
                          task.completed ? 'line-through text-slate-400' : 'text-[#111827]'
                        }`}
                      >
                        {task.title}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">{task.description}</p>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-1.5 font-mono tabular-nums">
                        <span>{task.estimatedMinutes} min</span>
                        {task.relatedResource && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-sans truncate max-w-[220px]">
                              {task.relatedResource}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleToggleTask(task)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border whitespace-nowrap shrink-0 transition-colors ${
                      task.completed
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {task.completed ? (
                      <span className="inline-flex items-center gap-1">
                        <Check className="w-3 h-3" /> {t(language, 'completedLabel')}
                      </span>
                    ) : (
                      t(language, 'markCompleted')
                    )}
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Progress Analytics */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div>
            <h2 className="text-base font-bold text-[#111827]">{t(language, 'analyticsTitle')}</h2>
            <p className="text-xs text-slate-500">
              Live metrics calculated from your stored assessments, tasks, and submissions.
            </p>
          </div>

          {/* Metric Bars */}
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="font-medium text-slate-700">Roadmap Completion</span>
                <span className="font-mono tabular-nums text-[#111827]">{roadmapPct}%</span>
              </div>
              <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#7057E8] rounded-full transition-all"
                  style={{ width: `${roadmapPct}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="font-medium text-slate-700">Assessment-Verified Skill Avg</span>
                <span className="font-mono tabular-nums text-[#111827]">{avgVerifiedSkill}%</span>
              </div>
              <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-600 rounded-full transition-all"
                  style={{ width: `${avgVerifiedSkill}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="font-medium text-slate-700">Self-Reported Skill Avg</span>
                <span className="font-mono tabular-nums text-[#111827]">{avgSelfSkill}%</span>
              </div>
              <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#4299F5] rounded-full transition-all"
                  style={{ width: `${avgSelfSkill}%` }}
                />
              </div>
            </div>
          </div>

          {/* Activity Distribution SVG Chart */}
          <div className="pt-4 border-t border-slate-100">
            <p className="text-xs font-semibold text-[#111827] mb-3">
              Workspace Activity Breakdown
            </p>
            <div className="space-y-2.5">
              {[
                { label: 'Resources Active', count: resources.filter((r) => r.status !== 'archived').length, max: 12, color: '#7057E8' },
                { label: 'Tasks Done', count: completedTasks, max: Math.max(dailyTasks.length, 5), color: '#16A34A' },
                { label: 'Projects Built', count: completedProjects, max: 6, color: '#4299F5' },
                { label: 'Milestones Done', count: completedWeeks, max: Math.max(roadmapWeeks.length, 8), color: '#111827' },
              ].map((row) => {
                const widthPct = Math.min(100, Math.round((row.count / row.max) * 100));
                return (
                  <div key={row.label} className="grid grid-cols-12 items-center gap-2 text-xs">
                    <span className="col-span-4 text-slate-600 truncate">{row.label}</span>
                    <div className="col-span-6 h-2.5 bg-slate-100 rounded overflow-hidden">
                      <div
                        className="h-full rounded"
                        style={{ width: `${widthPct}%`, backgroundColor: row.color }}
                      />
                    </div>
                    <span className="col-span-2 text-right font-mono tabular-nums text-slate-700">
                      {row.count}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
