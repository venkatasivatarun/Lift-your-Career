import React, { useMemo, useState } from 'react';
import { deleteDoc, doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Plus,
  Search,
  Send,
  Trash2,
} from 'lucide-react';
import { STARTER_RESOURCES_PRESETS } from '../../data/catalog';
import { generateResourceGuide } from '../../lib/api';
import {
  createSafeId,
  db,
  handleFirestoreError,
  isSafeHttpUrl,
  OperationType,
} from '../../lib/firebase';
import type {
  AppLanguage,
  LearningResource,
  PriorityLevel,
  ResourceCategory,
  ResourceStatus,
  ResourceType,
  ResourceUtilizationGuide,
  UserProfile,
} from '../../types';

interface SmartResourceHubProps {
  profile: UserProfile;
  language: AppLanguage;
  resources: LearningResource[];
}

const RESOURCE_TYPES: Array<{ value: ResourceType; label: string }> = [
  { value: 'youtube_video', label: 'YouTube Video' },
  { value: 'youtube_playlist', label: 'YouTube Playlist' },
  { value: 'online_course', label: 'Online Course' },
  { value: 'pdf', label: 'PDF / Guide' },
  { value: 'website', label: 'Website / Blog' },
  { value: 'documentation', label: 'Documentation' },
  { value: 'coding_platform', label: 'Coding Platform' },
  { value: 'github_repo', label: 'GitHub Repository' },
  { value: 'ai_tool', label: 'AI Tool' },
  { value: 'govt_portal', label: 'Government Portal (NPTEL/SWAYAM)' },
];

const CATEGORIES: ResourceCategory[] = [
  'Programming',
  'Data Science',
  'Communication',
  'Design',
  'Aptitude',
  'Interview Preparation',
  'Career Development',
  'Other',
];

export const SmartResourceHub: React.FC<SmartResourceHubProps> = ({
  profile,
  language,
  resources,
}) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('active');
  const [sortByPriority, setSortByPriority] = useState(true);

  // Add resource form state
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [resourceType, setResourceType] = useState<ResourceType>('youtube_playlist');
  const [category, setCategory] = useState<ResourceCategory>('Programming');
  const [relatedSkill, setRelatedSkill] = useState('');
  const [description, setDescription] = useState('');
  const [difficulty, setDifficulty] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Beginner');
  const [costType, setCostType] = useState<'Free' | 'Paid' | 'Freemium'>('Free');
  const [priority, setPriority] = useState<PriorityLevel>('high');
  const [personalNotes, setPersonalNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  // Utilization assistant state
  const [selectedResource, setSelectedResource] = useState<LearningResource | null>(null);
  const [customGoal, setCustomGoal] = useState(profile.careerGoal || 'Data Analyst');
  const [customKnowledge, setCustomKnowledge] = useState<string>(profile.skillLevel || 'beginner');
  const [customTime, setCustomTime] = useState(`${profile.dailyMinutes || 60} mins/day`);
  const [customDifficulty, setCustomDifficulty] = useState('Beginner');
  const [pastedNotes, setPastedNotes] = useState('');
  const [generatingGuide, setGeneratingGuide] = useState(false);
  const [guideError, setGuideError] = useState('');
  const [activeGuide, setActiveGuide] = useState<ResourceUtilizationGuide | null>(null);
  const [curationNotice, setCurationNotice] = useState('');

  const filteredResources = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = resources.filter((res) => {
      if (statusFilter === 'active' && res.status === 'archived') return false;
      if (statusFilter !== 'all' && statusFilter !== 'active' && res.status !== statusFilter) {
        return false;
      }
      if (categoryFilter !== 'All' && res.category !== categoryFilter) return false;
      if (
        q &&
        !res.title.toLowerCase().includes(q) &&
        !res.relatedSkill.toLowerCase().includes(q) &&
        !(res.description || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    if (sortByPriority) {
      const rank: Record<PriorityLevel, number> = { high: 0, medium: 1, low: 2 };
      return [...list].sort((a, b) => rank[a.priority] - rank[b.priority]);
    }
    return list;
  }, [resources, searchQuery, categoryFilter, statusFilter, sortByPriority]);

  const handleAddResource = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!title.trim() || !relatedSkill.trim()) {
      setFormError('Resource title and related skill are required.');
      return;
    }
    if (!isSafeHttpUrl(url.trim())) {
      setFormError('Please enter a valid http:// or https:// URL.');
      return;
    }

    setSaving(true);
    try {
      const id = createSafeId('res');
      await setDoc(doc(db, 'users', profile.uid, 'resources', id), {
        id,
        ownerId: profile.uid,
        title: title.trim().slice(0, 160),
        url: url.trim().slice(0, 500),
        resourceType,
        category,
        relatedSkill: relatedSkill.trim().slice(0, 80),
        description: description.trim().slice(0, 1000),
        difficulty,
        costType,
        personalNotes: personalNotes.trim().slice(0, 4000),
        status: 'planned',
        priority,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setTitle('');
      setUrl('');
      setRelatedSkill('');
      setDescription('');
      setPersonalNotes('');
      setShowAddForm(false);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${profile.uid}/resources`);
    } finally {
      setSaving(false);
    }
  };

  const handleAddStarterPreset = async (preset: (typeof STARTER_RESOURCES_PRESETS)[number]) => {
    try {
      const id = createSafeId('res');
      await setDoc(doc(db, 'users', profile.uid, 'resources', id), {
        id,
        ownerId: profile.uid,
        ...preset,
        personalNotes: '',
        status: 'planned',
        priority: 'high',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${profile.uid}/resources`);
    }
  };

  const handleStatusChange = async (res: LearningResource, status: ResourceStatus) => {
    try {
      await updateDoc(doc(db, 'users', profile.uid, 'resources', res.id), {
        status,
        updatedAt: serverTimestamp(),
      });
      if (selectedResource?.id === res.id) {
        setSelectedResource({ ...res, status });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${profile.uid}/resources/${res.id}`);
    }
  };

  const handleDeleteResource = async (resId: string) => {
    try {
      await deleteDoc(doc(db, 'users', profile.uid, 'resources', resId));
      if (selectedResource?.id === resId) {
        setSelectedResource(null);
        setActiveGuide(null);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${profile.uid}/resources/${resId}`);
    }
  };

  const handleSelectResource = (res: LearningResource) => {
    setSelectedResource(res);
    setPastedNotes(res.personalNotes || '');
    setCustomDifficulty(res.difficulty);
    setGuideError('');
    if (res.utilizationSummary) {
      try {
        setActiveGuide(JSON.parse(res.utilizationSummary) as ResourceUtilizationGuide);
      } catch {
        setActiveGuide(null);
      }
    } else {
      setActiveGuide(null);
    }
  };

  const handleGenerateGuide = async () => {
    if (!selectedResource) return;
    setGeneratingGuide(true);
    setGuideError('');
    try {
      const guide = await generateResourceGuide(
        {
          ...selectedResource,
          personalNotes: pastedNotes,
        },
        {
          careerGoal: customGoal,
          existingKnowledge: customKnowledge,
          availableTime: customTime,
          targetDifficulty: customDifficulty,
          language,
        }
      );
      setActiveGuide(guide);
      await updateDoc(doc(db, 'users', profile.uid, 'resources', selectedResource.id), {
        personalNotes: pastedNotes.slice(0, 4000),
        utilizationSummary: JSON.stringify(guide).slice(0, 8000),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      setGuideError(err instanceof Error ? err.message : 'Unable to generate utilization guide.');
    } finally {
      setGeneratingGuide(false);
    }
  };

  const handleSubmitForAdminCuration = async (res: LearningResource) => {
    setCurationNotice('');
    try {
      const reviewId = createSafeId('rev');
      await setDoc(doc(db, 'resourceReviews', reviewId), {
        id: reviewId,
        submitterId: profile.uid,
        submitterName: profile.displayName,
        title: res.title,
        url: res.url,
        resourceType: res.resourceType,
        category: res.category,
        description: res.description || '',
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setCurationNotice(`Submitted "${res.title}" for curator review.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'resourceReviews');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#111827]">Smart Resource Hub</h1>
          <p className="text-sm text-slate-600 mt-1">
            Turn any course, video playlist, PDF, or portal into a structured action plan and mini-project.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddForm((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium bg-[#7057E8] text-white rounded-lg hover:bg-[#5f46d8] whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>{showAddForm ? 'Close Form' : 'Add Resource'}</span>
        </button>
      </div>

      {curationNotice && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{curationNotice}</span>
        </div>
      )}

      {/* Resource Submission Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddResource}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <h2 className="text-base font-bold text-[#111827]">Save a Learning Resource</h2>
          {formError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Resource Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., SQL for Data Analysis Playlist"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Resource URL *</label>
              <input
                type="url"
                required
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Type</label>
              <select
                value={resourceType}
                onChange={(e) => setResourceType(e.target.value as ResourceType)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {RESOURCE_TYPES.map((rt) => (
                  <option key={rt.value} value={rt.value}>
                    {rt.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ResourceCategory)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Related Skill *
              </label>
              <input
                type="text"
                required
                value={relatedSkill}
                onChange={(e) => setRelatedSkill(e.target.value)}
                placeholder="e.g., SQL, React, Aptitude"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Difficulty</label>
              <select
                value={difficulty}
                onChange={(e) =>
                  setDifficulty(e.target.value as 'Beginner' | 'Intermediate' | 'Advanced')
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Cost</label>
              <select
                value={costType}
                onChange={(e) => setCostType(e.target.value as 'Free' | 'Paid' | 'Freemium')}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="Free">Free</option>
                <option value="Freemium">Freemium</option>
                <option value="Paid">Paid</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as PriorityLevel)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="high">High Priority</option>
                <option value="medium">Medium Priority</option>
                <option value="low">Low Priority</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What does this resource cover?"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Personal Notes or Syllabus Outline (optional — improves AI guide specificity)
            </label>
            <textarea
              rows={2}
              value={personalNotes}
              onChange={(e) => setPersonalNotes(e.target.value)}
              placeholder="Paste table of contents, video chapters, or notes..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 text-sm text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium bg-[#111827] text-white rounded-lg hover:bg-slate-800"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Save Resource</span>
            </button>
          </div>
        </form>
      )}

      {/* Search & Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search saved resources by title, skill, or topic..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#7057E8]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
          >
            <option value="All">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
          >
            <option value="active">Active Library</option>
            <option value="planned">Planned</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
            <option value="archived">Archived</option>
            <option value="all">All Statuses</option>
          </select>

          <button
            type="button"
            onClick={() => setSortByPriority((v) => !v)}
            className={`px-3 py-2 text-xs font-medium rounded-lg border ${
              sortByPriority
                ? 'bg-[#F5F3FF] border-[#7057E8] text-[#111827]'
                : 'bg-white border-slate-200 text-slate-600'
            }`}
          >
            Sort: Priority
          </button>
        </div>
      </div>

      {/* Main Two-Column Library + AI Utilization Assistant */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Resource Cards List */}
        <div className="lg:col-span-5 space-y-3">
          {filteredResources.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-6 text-center space-y-4">
              <BookOpen className="w-7 h-7 text-slate-400 mx-auto" />
              <div>
                <p className="text-sm font-semibold text-[#111827]">Your library has no matching items</p>
                <p className="text-xs text-slate-500 mt-1">
                  Add a YouTube tutorial, course, or documentation link—or load one of these free starter resources:
                </p>
              </div>
              <div className="space-y-2 text-left">
                {STARTER_RESOURCES_PRESETS.map((preset) => (
                  <div
                    key={preset.title}
                    className="p-3 border border-slate-200 rounded-lg flex items-center justify-between gap-2 bg-[#FAFAFE]"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#111827] truncate">{preset.title}</p>
                      <p className="text-xs text-slate-500 truncate">{preset.relatedSkill}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleAddStarterPreset(preset)}
                      className="px-2.5 py-1 text-xs font-medium bg-[#111827] text-white rounded hover:bg-slate-800 shrink-0"
                    >
                      Save
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            filteredResources.map((res) => {
              const isSelected = selectedResource?.id === res.id;
              return (
                <div
                  key={res.id}
                  onClick={() => handleSelectResource(res)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') handleSelectResource(res);
                  }}
                  className={`bg-white border rounded-xl p-4 cursor-pointer transition-colors ${
                    isSelected
                      ? 'border-[#7057E8] ring-2 ring-[#7057E8]/15'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                        <span>{res.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{res.difficulty}</span>
                        <span aria-hidden="true">·</span>
                        <span className="capitalize">{res.priority} priority</span>
                      </div>
                      <h3 className="text-sm font-bold text-[#111827] truncate">{res.title}</h3>
                      <p className="text-xs text-slate-600 mt-0.5">Skill: {res.relatedSkill}</p>
                    </div>

                    {isSafeHttpUrl(res.url) && (
                      <a
                        href={res.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        aria-label={`Open ${res.title}`}
                        className="p-1.5 text-slate-400 hover:text-[#111827] rounded"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    )}
                  </div>

                  <div
                    className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <select
                      value={res.status}
                      onChange={(e) => void handleStatusChange(res, e.target.value as ResourceStatus)}
                      aria-label="Resource status"
                      className="text-xs px-2 py-1 border border-slate-200 rounded bg-[#FAFAFE] text-slate-700"
                    >
                      <option value="planned">Planned</option>
                      <option value="in_progress">In Progress</option>
                      <option value="completed">Completed</option>
                      <option value="archived">Archived</option>
                    </select>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleSubmitForAdminCuration(res)}
                        title="Recommend to student catalog"
                        className="text-xs text-slate-500 hover:text-[#7057E8] inline-flex items-center gap-1"
                      >
                        <Send className="w-3 h-3" />
                        <span>Share</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteResource(res.id)}
                        aria-label={`Delete ${res.title}`}
                        className="text-slate-400 hover:text-red-600 p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* AI Resource Utilization Assistant */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          {!selectedResource ? (
            <div className="py-12 text-center">
              <BookOpen className="w-8 h-8 text-[#7057E8] mx-auto mb-3" />
              <h2 className="text-base font-bold text-[#111827] mb-1">
                AI Resource Utilization Assistant
              </h2>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                Select any resource on the left to generate a structured study guide: objectives, what to focus on, what to skip, note-taking method, exercises, and a mini-project.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="pb-4 border-b border-slate-200">
                <p className="text-xs font-mono text-[#7057E8] mb-1">
                  RESOURCE → OBJECTIVES → ACTION PLAN → PRACTICE → PROJECT → OUTCOME
                </p>
                <h2 className="text-lg font-bold text-[#111827]">{selectedResource.title}</h2>
                <p className="text-xs text-slate-500 mt-1">
                  {selectedResource.category} · {selectedResource.relatedSkill} ·{' '}
                  {selectedResource.costType}
                </p>
              </div>

              {/* Customization Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#FAFAFE] border border-slate-200 rounded-lg p-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Career Goal Context
                  </label>
                  <input
                    type="text"
                    value={customGoal}
                    onChange={(e) => setCustomGoal(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Existing Knowledge
                  </label>
                  <input
                    type="text"
                    value={customKnowledge}
                    onChange={(e) => setCustomKnowledge(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Available Study Time
                  </label>
                  <input
                    type="text"
                    value={customTime}
                    onChange={(e) => setCustomTime(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Target Difficulty
                  </label>
                  <select
                    value={customDifficulty}
                    onChange={(e) => setCustomDifficulty(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Paste Syllabus / Video Chapters / Notes for Deeper Analysis
                  </label>
                  <textarea
                    rows={2}
                    value={pastedNotes}
                    onChange={(e) => setPastedNotes(e.target.value)}
                    placeholder="Paste timestamps, PDF headings, or topic list here..."
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                  />
                </div>
                <div className="sm:col-span-2 flex justify-end">
                  <button
                    type="button"
                    disabled={generatingGuide}
                    onClick={() => void handleGenerateGuide()}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#111827] text-white rounded-lg hover:bg-slate-800 disabled:opacity-60"
                  >
                    {generatingGuide && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>
                      {activeGuide ? 'Regenerate Utilization Guide' : 'Generate Utilization Guide'}
                    </span>
                  </button>
                </div>
              </div>

              {guideError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{guideError}</span>
                </div>
              )}

              {activeGuide && (
                <div className="space-y-5 text-sm">
                  {/* Honest preliminary disclosure */}
                  <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
                    <span className="font-semibold">
                      {activeGuide.isPreliminaryPlan
                        ? 'Preliminary Utilization Plan: '
                        : 'Notes-Backed Utilization Plan: '}
                    </span>
                    {activeGuide.disclosureNote}
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold text-slate-500 mb-1">
                      01. Why This Resource Is Useful
                    </h3>
                    <p className="text-slate-800 leading-relaxed">{activeGuide.whyUseful}</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 bg-[#FAFAFE] border border-slate-200 rounded-lg">
                      <h3 className="text-xs font-semibold text-[#111827] mb-2">
                        02. What You Should Learn
                      </h3>
                      <ul className="space-y-1.5 text-xs text-slate-700 list-disc pl-4">
                        {activeGuide.learningObjectives.map((item, i) => (
                          <li key={i}>{item}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="p-4 bg-[#FAFAFE] border border-slate-200 rounded-lg">
                      <h3 className="text-xs font-semibold text-[#111827] mb-2">
                        03. Prerequisites
                      </h3>
                      <ul className="space-y-1.5 text-xs text-slate-700 list-disc pl-4">
                        {activeGuide.prerequisites.map((item, i) => (
                          <li key={i}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold text-slate-500 mb-2">
                      04. Recommended Learning Order
                    </h3>
                    <ol className="space-y-1.5 text-xs text-slate-700 list-decimal pl-5">
                      {activeGuide.recommendedOrder.map((step, i) => (
                        <li key={i}>{step}</li>
                      ))}
                    </ol>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 border border-emerald-200 bg-emerald-50/40 rounded-lg">
                      <h3 className="text-xs font-semibold text-emerald-900 mb-2">
                        05. Important Topics to Focus On
                      </h3>
                      <ul className="space-y-1 text-xs text-emerald-900 list-disc pl-4">
                        {activeGuide.focusTopics.map((item, i) => (
                          <li key={i}>{item}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="p-4 border border-slate-200 bg-slate-50 rounded-lg">
                      <h3 className="text-xs font-semibold text-slate-800 mb-2">
                        06. Topics You Can Skip for Now
                      </h3>
                      <ul className="space-y-1 text-xs text-slate-600 list-disc pl-4">
                        {activeGuide.skipTopics.map((item, i) => (
                          <li key={i}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold text-slate-500 mb-1">
                      07. How to Take Useful Notes
                    </h3>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      {activeGuide.noteTakingStrategy}
                    </p>
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold text-slate-500 mb-2">
                      08. Practical Exercises After Learning
                    </h3>
                    <ul className="space-y-1.5 text-xs text-slate-700 list-disc pl-4">
                      {activeGuide.practicalExercises.map((ex, i) => (
                        <li key={i}>{ex}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-4 border border-[#7057E8]/30 bg-[#F5F3FF]/60 rounded-lg">
                    <h3 className="text-xs font-semibold text-[#7057E8] mb-1">
                      09. Mini-Project Based on This Resource
                    </h3>
                    <p className="text-sm font-bold text-[#111827] mb-1">
                      {activeGuide.miniProject.title}
                    </p>
                    <p className="text-xs text-slate-700 mb-2">{activeGuide.miniProject.goal}</p>
                    <ol className="space-y-1 text-xs text-slate-700 list-decimal pl-4">
                      {activeGuide.miniProject.steps.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ol>
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold text-slate-500 mb-1">
                      10. How to Demonstrate This Skill to Employers
                    </h3>
                    <p className="text-xs text-slate-800 leading-relaxed">
                      {activeGuide.skillOutcome}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
