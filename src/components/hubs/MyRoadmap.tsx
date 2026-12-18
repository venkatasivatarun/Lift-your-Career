import React, { useState } from 'react';
import { doc, serverTimestamp, updateDoc, writeBatch } from 'firebase/firestore';
import {
  AlertCircle,
  Calendar,
  Check,
  Layers,
  Loader2,
  PauseCircle,
  PlayCircle,
  RefreshCw,
} from 'lucide-react';
import { generateLearningRoadmap } from '../../lib/api';
import { createSafeId, db, handleFirestoreError, OperationType } from '../../lib/firebase';
import type {
  AppLanguage,
  DailyTask,
  LearningResource,
  RoadmapWeek,
  SkillAssessment,
  UserProfile,
} from '../../types';

interface MyRoadmapProps {
  profile: UserProfile;
  language: AppLanguage;
  roadmapWeeks: RoadmapWeek[];
  dailyTasks: DailyTask[];
  skills: SkillAssessment[];
  resources: LearningResource[];
}

export const MyRoadmap: React.FC<MyRoadmapProps> = ({
  profile,
  language,
  roadmapWeeks,
  dailyTasks,
  skills,
  resources,
}) => {
  const [careerGoal, setCareerGoal] = useState(profile.careerGoal || 'Data Analyst');
  const [dailyMinutes, setDailyMinutes] = useState(profile.dailyMinutes || 60);
  const [learningStyle, setLearningStyle] = useState('Hands-on projects + concise tutorials');
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const [adaptationNote, setAdaptationNote] = useState('');

  const sortedWeeks = [...roadmapWeeks].sort((a, b) => a.weekNumber - b.weekNumber);

  const handleGenerateRoadmap = async () => {
    setGenerating(true);
    setError('');
    try {
      const skillGaps = skills
        .filter((s) => s.requiredLevel > Math.max(s.verifiedLevel, s.selfReportedLevel))
        .map((s) => s.skillName);

      const completedCount =
        roadmapWeeks.filter((w) => w.status === 'completed').length +
        dailyTasks.filter((t) => t.completed).length;

      const plan = await generateLearningRoadmap({
        careerGoal,
        skillLevel: profile.skillLevel || 'beginner',
        dailyMinutes,
        learningStyle,
        skillGaps,
        savedResources: resources.map((r) => r.title),
        completedCount,
        language,
      });

      setAdaptationNote(plan.adaptationNote);

      const batch = writeBatch(db);
      // Remove previous incomplete roadmap weeks so regeneration stays clean
      roadmapWeeks.forEach((old) => {
        batch.delete(doc(db, 'users', profile.uid, 'roadmapWeeks', old.id));
      });
      dailyTasks
        .filter((t) => !t.completed)
        .forEach((oldTask) => {
          batch.delete(doc(db, 'users', profile.uid, 'dailyTasks', oldTask.id));
        });

      (plan.weeks || []).slice(0, 12).forEach((w, idx) => {
        const id = createSafeId(`wk${w.weekNumber || idx + 1}`);
        batch.set(doc(db, 'users', profile.uid, 'roadmapWeeks', id), {
          id,
          ownerId: profile.uid,
          weekNumber: w.weekNumber || idx + 1,
          title: w.title.slice(0, 140),
          careerGoal: careerGoal.slice(0, 120),
          learningObjective: w.learningObjective.slice(0, 500),
          recommendedResource: (w.recommendedResource || '').slice(0, 300),
          estimatedHours: Number(w.estimatedHours) || 5,
          practicalTask: w.practicalTask.slice(0, 500),
          expectedOutcome: w.expectedOutcome.slice(0, 400),
          status: idx === 0 ? 'in_progress' : 'planned',
          scheduledDate: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      (plan.todaysTasks || []).slice(0, 5).forEach((task) => {
        const taskId = createSafeId('task');
        batch.set(doc(db, 'users', profile.uid, 'dailyTasks', taskId), {
          id: taskId,
          ownerId: profile.uid,
          title: task.title.slice(0, 140),
          description: task.description.slice(0, 500),
          estimatedMinutes: Math.min(Math.max(Number(task.estimatedMinutes) || 30, 10), 240),
          relatedResource: (task.relatedResource || '').slice(0, 200),
          completed: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      await batch.commit();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate roadmap.');
    } finally {
      setGenerating(false);
    }
  };

  const handleUpdateWeek = async (
    week: RoadmapWeek,
    updates: Partial<Pick<RoadmapWeek, 'status' | 'scheduledDate'>>
  ) => {
    try {
      await updateDoc(doc(db, 'users', profile.uid, 'roadmapWeeks', week.id), {
        ...updates,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${profile.uid}/roadmapWeeks/${week.id}`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#111827]">My Roadmap</h1>
          <p className="text-sm text-slate-600 mt-1">
            Personalized weekly milestones calibrated to your skill gaps, saved resources, and daily schedule.
          </p>
        </div>
        <button
          type="button"
          disabled={generating}
          onClick={() => void handleGenerateRoadmap()}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium bg-[#7057E8] text-white rounded-lg hover:bg-[#5f46d8] disabled:opacity-60 whitespace-nowrap shrink-0"
        >
          {generating ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <RefreshCw className="w-4 h-4" />
          )}
          <span>{sortedWeeks.length > 0 ? 'Regenerate Plan' : 'Generate My Roadmap'}</span>
        </button>
      </div>

      {/* Configuration Strip */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Career Goal</label>
          <input
            type="text"
            value={careerGoal}
            onChange={(e) => setCareerGoal(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Daily Learning Time (minutes)
          </label>
          <input
            type="number"
            min={15}
            max={360}
            value={dailyMinutes}
            onChange={(e) => setDailyMinutes(Number(e.target.value))}
            className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Preferred Learning Style
          </label>
          <select
            value={learningStyle}
            onChange={(e) => setLearningStyle(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            <option value="Hands-on projects + concise tutorials">
              Hands-on projects + concise tutorials
            </option>
            <option value="Video playlists + guided exercises">
              Video playlists + guided exercises
            </option>
            <option value="Documentation + coding challenges">
              Documentation + coding challenges
            </option>
          </select>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {adaptationNote && (
        <div className="p-3.5 rounded-lg bg-[#F5F3FF] border border-[#7057E8]/25 text-xs text-[#111827]">
          <span className="font-semibold">Roadmap Adaptation:</span> {adaptationNote}
        </div>
      )}

      {sortedWeeks.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <Layers className="w-8 h-8 text-[#7057E8] mx-auto mb-3" />
          <h2 className="text-base font-bold text-[#111827] mb-1">No roadmap generated yet</h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto mb-5">
            Click &ldquo;Generate My Roadmap&rdquo; to create an 8-week learning plan and daily action items based on your goal and saved resources.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {sortedWeeks.map((week) => {
            const isDone = week.status === 'completed';
            const isPaused = week.status === 'paused';
            return (
              <div
                key={week.id}
                className={`bg-white border rounded-xl p-6 transition-colors ${
                  isDone
                    ? 'border-emerald-200 bg-emerald-50/20'
                    : isPaused
                    ? 'border-amber-200 bg-amber-50/20'
                    : 'border-slate-200'
                }`}
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-mono text-slate-500 mb-1">
                      <span className="text-[#7057E8] font-semibold">Week {week.weekNumber}</span>
                      <span aria-hidden="true">·</span>
                      <span>{week.estimatedHours} hrs est.</span>
                      <span aria-hidden="true">·</span>
                      <span className="capitalize">{week.status.replace('_', ' ')}</span>
                    </div>
                    <h3 className="text-base font-bold text-[#111827]">{week.title}</h3>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 border border-slate-200 rounded-lg px-2.5 py-1.5 bg-[#FAFAFE]">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      <input
                        type="date"
                        value={week.scheduledDate || ''}
                        onChange={(e) =>
                          void handleUpdateWeek(week, { scheduledDate: e.target.value })
                        }
                        aria-label={`Reschedule week ${week.weekNumber}`}
                        className="bg-transparent text-xs focus:outline-none"
                      />
                    </label>

                    <button
                      type="button"
                      onClick={() =>
                        void handleUpdateWeek(week, {
                          status: isPaused ? 'in_progress' : 'paused',
                        })
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50"
                    >
                      {isPaused ? (
                        <>
                          <PlayCircle className="w-3.5 h-3.5" /> Resume
                        </>
                      ) : (
                        <>
                          <PauseCircle className="w-3.5 h-3.5" /> Pause
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        void handleUpdateWeek(week, {
                          status: isDone ? 'in_progress' : 'completed',
                        })
                      }
                      className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg border ${
                        isDone
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'bg-[#111827] border-[#111827] text-white hover:bg-slate-800'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{isDone ? 'Completed' : 'Mark Complete'}</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 text-xs">
                  <div>
                    <p className="font-semibold text-slate-500 mb-1">Learning Objective</p>
                    <p className="text-slate-700 leading-relaxed">{week.learningObjective}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-slate-500 mb-1">Practical Task</p>
                    <p className="text-slate-700 leading-relaxed">{week.practicalTask}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-slate-500 mb-1">Recommended Resource</p>
                    <p className="text-slate-700">{week.recommendedResource || 'Use Smart Resource Hub'}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-slate-500 mb-1">Expected Outcome</p>
                    <p className="text-slate-700">{week.expectedOutcome}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
