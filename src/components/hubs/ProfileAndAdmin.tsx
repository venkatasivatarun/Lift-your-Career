import React, { useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { CheckCircle2, Loader2, Shield, Trash2 } from 'lucide-react';
import {
  BOOTSTRAP_ADMIN_EMAIL,
  createSafeId,
  db,
  handleFirestoreError,
  isSafeHttpUrl,
  OperationType,
} from '../../lib/firebase';
import type {
  AppLanguage,
  CommunityPost,
  ModerationReport,
  OpportunityListing,
  ResourceReview,
  SkillLevel,
  UserProfile,
} from '../../types';

interface ProfileSettingsProps {
  profile: UserProfile;
  onProfileUpdated: (updated: UserProfile) => void;
}

export const ProfileSettings: React.FC<ProfileSettingsProps> = ({
  profile,
  onProfileUpdated,
}) => {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [collegeName, setCollegeName] = useState(profile.collegeName || '');
  const [degree, setDegree] = useState(profile.degree || '');
  const [branch, setBranch] = useState(profile.branch || '');
  const [academicYear, setAcademicYear] = useState(profile.academicYear || '');
  const [careerGoal, setCareerGoal] = useState(profile.careerGoal || '');
  const [skillLevel, setSkillLevel] = useState<SkillLevel>(profile.skillLevel || 'beginner');
  const [preferredLanguage, setPreferredLanguage] = useState<AppLanguage>(
    profile.preferredLanguage || 'en'
  );
  const [dailyMinutes, setDailyMinutes] = useState(profile.dailyMinutes || 60);
  const [bio, setBio] = useState(profile.bio || '');
  const [githubUrl, setGithubUrl] = useState(profile.githubUrl || '');
  const [linkedinUrl, setLinkedinUrl] = useState(profile.linkedinUrl || '');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaved(false);
    if (githubUrl.trim() && !isSafeHttpUrl(githubUrl.trim())) {
      setError('GitHub URL must start with http:// or https://');
      return;
    }
    if (linkedinUrl.trim() && !isSafeHttpUrl(linkedinUrl.trim())) {
      setError('LinkedIn URL must start with http:// or https://');
      return;
    }

    setSaving(true);
    try {
      const updates = {
        displayName: displayName.trim().slice(0, 100) || profile.displayName,
        collegeName: collegeName.trim().slice(0, 150),
        degree: degree.trim().slice(0, 100),
        branch: branch.trim().slice(0, 100),
        academicYear: academicYear.trim().slice(0, 40),
        careerGoal: careerGoal.trim().slice(0, 120),
        skillLevel,
        preferredLanguage,
        dailyMinutes: Math.min(Math.max(Number(dailyMinutes) || 60, 15), 480),
        bio: bio.trim().slice(0, 600),
        githubUrl: githubUrl.trim().slice(0, 300),
        linkedinUrl: linkedinUrl.trim().slice(0, 300),
        updatedAt: serverTimestamp(),
      };
      await updateDoc(doc(db, 'users', profile.uid), updates);
      onProfileUpdated({ ...profile, ...updates });
      setSaved(true);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${profile.uid}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-[#111827]">Profile & Learning Preferences</h1>
        <p className="text-sm text-slate-600 mt-1">
          Update your academic background, career goal, daily learning time, and preferred language.
        </p>
      </div>

      <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}
        {saved && (
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Profile saved successfully.</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Full Name *</label>
            <input
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">College Name</label>
            <input
              type="text"
              value={collegeName}
              onChange={(e) => setCollegeName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Degree</label>
            <input
              type="text"
              value={degree}
              onChange={(e) => setDegree(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Branch / Major</label>
            <input
              type="text"
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Academic Year</label>
            <input
              type="text"
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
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
            <label className="block text-xs font-medium text-slate-700 mb-1">Skill Level</label>
            <select
              value={skillLevel}
              onChange={(e) => setSkillLevel(e.target.value as SkillLevel)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Preferred Language
            </label>
            <select
              value={preferredLanguage}
              onChange={(e) => setPreferredLanguage(e.target.value as AppLanguage)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="en">English</option>
              <option value="te">తెలుగు (Telugu)</option>
              <option value="hi">हिन्दी (Hindi)</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Daily Learning Time (minutes)
          </label>
          <input
            type="number"
            min={15}
            max={480}
            value={dailyMinutes}
            onChange={(e) => setDailyMinutes(Number(e.target.value))}
            className="w-36 px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Short Bio</label>
          <textarea
            rows={2}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">GitHub URL</label>
            <input
              type="url"
              value={githubUrl}
              onChange={(e) => setGithubUrl(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">LinkedIn URL</label>
            <input
              type="url"
              value={linkedinUrl}
              onChange={(e) => setLinkedinUrl(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-[#111827] text-white rounded-lg hover:bg-slate-800 disabled:opacity-60"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Save Changes</span>
          </button>
        </div>
      </form>
    </div>
  );
};

interface AdminConsoleProps {
  profile: UserProfile;
  opportunities: OpportunityListing[];
  onOpportunitiesChanged: () => Promise<void>;
}

export const AdminConsole: React.FC<AdminConsoleProps> = ({
  profile,
  opportunities,
  onOpportunitiesChanged,
}) => {
  const isAuthorizedAdmin =
    profile.role === 'admin' || profile.email === BOOTSTRAP_ADMIN_EMAIL;

  const [users, setUsers] = useState<UserProfile[]>([]);
  const [reviews, setReviews] = useState<ResourceReview[]>([]);
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [reports, setReports] = useState<ModerationReport[]>([]);
  const [loading, setLoading] = useState(true);

  // Add Opportunity form
  const [oppTitle, setOppTitle] = useState('');
  const [oppOrg, setOppOrg] = useState('');
  const [oppCategory, setOppCategory] =
    useState<OpportunityListing['category']>('Internships');
  const [oppEligibility, setOppEligibility] = useState('');
  const [oppLocation, setOppLocation] = useState('Remote');
  const [oppDeadline, setOppDeadline] = useState('');
  const [oppCost, setOppCost] = useState('Free');
  const [oppUrl, setOppUrl] = useState('');
  const [oppDesc, setOppDesc] = useState('');
  const [oppError, setOppError] = useState('');

  const loadAdminData = async () => {
    if (!isAuthorizedAdmin) return;
    setLoading(true);
    try {
      const [usersSnap, revSnap, postsSnap, repSnap] = await Promise.all([
        getDocs(query(collection(db, 'users'), limit(50))),
        getDocs(query(collection(db, 'resourceReviews'), orderBy('createdAt', 'desc'), limit(30))),
        getDocs(query(collection(db, 'communityPosts'), orderBy('createdAt', 'desc'), limit(30))),
        getDocs(query(collection(db, 'moderationReports'), orderBy('createdAt', 'desc'), limit(30))),
      ]);
      setUsers(usersSnap.docs.map((d) => d.data() as UserProfile));
      setReviews(revSnap.docs.map((d) => d.data() as ResourceReview));
      setPosts(postsSnap.docs.map((d) => d.data() as CommunityPost));
      setReports(repSnap.docs.map((d) => d.data() as ModerationReport));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'admin_console');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAdminData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthorizedAdmin]);

  if (!isAuthorizedAdmin) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
        <Shield className="w-8 h-8 text-red-500 mx-auto mb-3" />
        <h2 className="text-lg font-bold text-[#111827]">Administrator Access Required</h2>
        <p className="text-sm text-slate-600 mt-1">
          Administrator operations are enforced by Firestore security rules and require an authorized admin account.
        </p>
      </div>
    );
  }

  const handleToggleUserStatus = async (u: UserProfile) => {
    const nextStatus = u.status === 'active' ? 'suspended' : 'active';
    try {
      await updateDoc(doc(db, 'users', u.uid), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      setUsers((prev) => prev.map((x) => (x.uid === u.uid ? { ...x, status: nextStatus } : x)));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${u.uid}`);
    }
  };

  const handleReviewStatus = async (rev: ResourceReview, status: 'approved' | 'rejected') => {
    try {
      await updateDoc(doc(db, 'resourceReviews', rev.id), {
        status,
        updatedAt: serverTimestamp(),
      });
      setReviews((prev) => prev.map((r) => (r.id === rev.id ? { ...r, status } : r)));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `resourceReviews/${rev.id}`);
    }
  };

  const handleModeratePost = async (post: CommunityPost, status: CommunityPost['status']) => {
    try {
      await updateDoc(doc(db, 'communityPosts', post.id), {
        status,
        updatedAt: serverTimestamp(),
      });
      setPosts((prev) => prev.map((p) => (p.id === post.id ? { ...p, status } : p)));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `communityPosts/${post.id}`);
    }
  };

  const handleReportStatus = async (rep: ModerationReport, status: ModerationReport['status']) => {
    try {
      await updateDoc(doc(db, 'moderationReports', rep.id), {
        status,
        updatedAt: serverTimestamp(),
      });
      setReports((prev) => prev.map((r) => (r.id === rep.id ? { ...r, status } : r)));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `moderationReports/${rep.id}`);
    }
  };

  const handleCreateOpportunity = async (e: React.FormEvent) => {
    e.preventDefault();
    setOppError('');
    if (!isSafeHttpUrl(oppUrl.trim())) {
      setOppError('Official application URL must start with http:// or https://');
      return;
    }
    try {
      const id = createSafeId('opp');
      await setDoc(doc(db, 'opportunities', id), {
        id,
        title: oppTitle.trim().slice(0, 160),
        organization: oppOrg.trim().slice(0, 120),
        category: oppCategory,
        eligibility: oppEligibility.trim().slice(0, 240) || 'Open to eligible students',
        location: oppLocation.trim().slice(0, 100) || 'Remote',
        deadline: oppDeadline.trim().slice(0, 60) || 'Rolling',
        cost: oppCost.trim().slice(0, 60) || 'Free',
        applicationUrl: oppUrl.trim().slice(0, 400),
        description: oppDesc.trim().slice(0, 1200) || 'Verified opportunity listing.',
        isDemo: false,
        createdBy: profile.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setOppTitle('');
      setOppOrg('');
      setOppEligibility('');
      setOppDeadline('');
      setOppUrl('');
      setOppDesc('');
      await onOpportunitiesChanged();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'opportunities');
    }
  };

  const handleDeleteOpportunity = async (oppId: string) => {
    try {
      await deleteDoc(doc(db, 'opportunities', oppId));
      await onOpportunitiesChanged();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `opportunities/${oppId}`);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-[#111827]">Admin Console</h1>
        <p className="text-sm text-slate-600 mt-1">
          Role-protected management for users, submitted resources, community moderation, reports, and opportunities.
        </p>
      </div>

      {/* Platform Usage Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Registered Students</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#111827] mt-1">
            {users.length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Resource Submissions</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#111827] mt-1">
            {reviews.filter((r) => r.status === 'pending').length} pending
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Open Moderation Reports</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#111827] mt-1">
            {reports.filter((r) => r.status === 'open').length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Managed Opportunities</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#111827] mt-1">
            {opportunities.length}
          </p>
        </div>
      </div>

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
          Loading administrative records...
        </div>
      ) : (
        <>
          {/* User Management */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-bold text-[#111827]">User Accounts</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-2 pr-4">Name</th>
                    <th className="py-2 pr-4">Email</th>
                    <th className="py-2 pr-4">Goal</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((u) => (
                    <tr key={u.uid}>
                      <td className="py-2.5 pr-4 font-medium text-[#111827]">{u.displayName}</td>
                      <td className="py-2.5 pr-4 text-slate-600">{u.email}</td>
                      <td className="py-2.5 pr-4 text-slate-600">{u.careerGoal || '—'}</td>
                      <td className="py-2.5 pr-4 capitalize">{u.status}</td>
                      <td className="py-2.5 text-right">
                        {u.uid !== profile.uid && (
                          <button
                            type="button"
                            onClick={() => void handleToggleUserStatus(u)}
                            className="px-2.5 py-1 border border-slate-300 rounded text-slate-700 hover:bg-slate-50"
                          >
                            {u.status === 'active' ? 'Suspend' : 'Activate'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Resource Reviews & Moderation Reports */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
              <h2 className="text-base font-bold text-[#111827]">Submitted Resource Reviews</h2>
              {reviews.length === 0 ? (
                <p className="text-xs text-slate-500">No resource submissions queued.</p>
              ) : (
                reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="p-3 bg-[#FAFAFE] border border-slate-200 rounded-lg text-xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#111827]">{rev.title}</span>
                      <span className="capitalize font-mono text-slate-500">{rev.status}</span>
                    </div>
                    <p className="text-slate-500">
                      By {rev.submitterName} · {rev.category}
                    </p>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => void handleReviewStatus(rev, 'approved')}
                        className="px-2.5 py-1 bg-emerald-600 text-white rounded"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleReviewStatus(rev, 'rejected')}
                        className="px-2.5 py-1 border border-slate-300 rounded text-slate-700"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))
              )}
            </section>

            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
              <h2 className="text-base font-bold text-[#111827]">Moderation Reports</h2>
              {reports.length === 0 ? (
                <p className="text-xs text-slate-500">No reports filed.</p>
              ) : (
                reports.map((rep) => (
                  <div
                    key={rep.id}
                    className="p-3 bg-[#FAFAFE] border border-slate-200 rounded-lg text-xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#111827]">{rep.reason}</span>
                      <span className="capitalize font-mono text-slate-500">{rep.status}</span>
                    </div>
                    <p className="text-slate-600">
                      Target: {rep.targetType} ({rep.targetId})
                    </p>
                    {rep.details && <p className="text-slate-500">{rep.details}</p>}
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => void handleReportStatus(rep, 'reviewed')}
                        className="px-2.5 py-1 border border-slate-300 rounded"
                      >
                        Mark Reviewed
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleReportStatus(rep, 'resolved')}
                        className="px-2.5 py-1 bg-[#111827] text-white rounded"
                      >
                        Resolve
                      </button>
                    </div>
                  </div>
                ))
              )}
            </section>
          </div>

          {/* Community Moderation */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
            <h2 className="text-base font-bold text-[#111827]">Community Content Moderation</h2>
            {posts.length === 0 ? (
              <p className="text-xs text-slate-500">No community posts yet.</p>
            ) : (
              <div className="space-y-2">
                {posts.map((post) => (
                  <div
                    key={post.id}
                    className="p-3 bg-[#FAFAFE] border border-slate-200 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[#111827]">{post.title}</p>
                      <p className="text-slate-500">
                        {post.authorName} · Status: <span className="capitalize">{post.status}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleModeratePost(post, 'active')}
                        className="px-2.5 py-1 border border-slate-300 rounded"
                      >
                        Active
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleModeratePost(post, 'flagged')}
                        className="px-2.5 py-1 border border-amber-300 text-amber-800 rounded"
                      >
                        Flag
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleModeratePost(post, 'removed')}
                        className="px-2.5 py-1 bg-red-600 text-white rounded"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Manage Opportunities */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-bold text-[#111827]">Publish Verified Opportunity</h2>
            {oppError && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                {oppError}
              </div>
            )}
            <form onSubmit={handleCreateOpportunity} className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <input
                type="text"
                required
                value={oppTitle}
                onChange={(e) => setOppTitle(e.target.value)}
                placeholder="Opportunity Title *"
                className="px-3 py-2 border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                required
                value={oppOrg}
                onChange={(e) => setOppOrg(e.target.value)}
                placeholder="Organization *"
                className="px-3 py-2 border border-slate-300 rounded-lg"
              />
              <select
                value={oppCategory}
                onChange={(e) =>
                  setOppCategory(e.target.value as OpportunityListing['category'])
                }
                className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                <option value="Internships">Internships</option>
                <option value="Scholarships">Scholarships</option>
                <option value="Hackathons">Hackathons</option>
                <option value="Competitions">Competitions</option>
                <option value="Free Certifications">Free Certifications</option>
                <option value="Workshops">Workshops</option>
                <option value="Fellowships">Fellowships</option>
                <option value="Student Programs">Student Programs</option>
                <option value="Entry-level Jobs">Entry-level Jobs</option>
              </select>
              <input
                type="text"
                value={oppEligibility}
                onChange={(e) => setOppEligibility(e.target.value)}
                placeholder="Eligibility"
                className="px-3 py-2 border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                value={oppLocation}
                onChange={(e) => setOppLocation(e.target.value)}
                placeholder="Location / Remote"
                className="px-3 py-2 border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                value={oppDeadline}
                onChange={(e) => setOppDeadline(e.target.value)}
                placeholder="Deadline (e.g., May 30, 2027)"
                className="px-3 py-2 border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                value={oppCost}
                onChange={(e) => setOppCost(e.target.value)}
                placeholder="Cost (e.g., Free)"
                className="px-3 py-2 border border-slate-300 rounded-lg"
              />
              <input
                type="url"
                required
                value={oppUrl}
                onChange={(e) => setOppUrl(e.target.value)}
                placeholder="Official Application URL (https://...) *"
                className="sm:col-span-2 px-3 py-2 border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                value={oppDesc}
                onChange={(e) => setOppDesc(e.target.value)}
                placeholder="Short description"
                className="sm:col-span-2 px-3 py-2 border border-slate-300 rounded-lg"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-[#111827] text-white font-semibold rounded-lg"
              >
                Publish Listing
              </button>
            </form>

            {opportunities.length > 0 && (
              <div className="pt-3 border-t border-slate-100 space-y-2">
                {opportunities.map((o) => (
                  <div
                    key={o.id}
                    className="p-3 bg-[#FAFAFE] border border-slate-200 rounded-lg flex items-center justify-between text-xs"
                  >
                    <div>
                      <span className="font-semibold text-[#111827]">{o.title}</span>
                      <span className="text-slate-500 ml-2">({o.organization})</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDeleteOpportunity(o.id)}
                      className="text-red-600 hover:text-red-700 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
};
