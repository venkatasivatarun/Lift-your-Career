import React, { useEffect, useMemo, useState } from 'react';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  ExternalLink,
  Flag,
  Heart,
  Loader2,
  MessageCircle,
  Plus,
  Search,
} from 'lucide-react';
import {
  createSafeId,
  db,
  handleFirestoreError,
  isSafeHttpUrl,
  OperationType,
} from '../../lib/firebase';
import type { CommunityComment, CommunityPost, UserProfile } from '../../types';

interface StudentCommunityProps {
  profile: UserProfile;
}

export const StudentCommunity: React.FC<StudentCommunityProps> = ({ profile }) => {
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');

  const [showComposer, setShowComposer] = useState(false);
  const [postType, setPostType] = useState<CommunityPost['postType']>('resource');
  const [category, setCategory] = useState('Programming');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Comments & likes state
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const [openCommentsPostId, setOpenCommentsPostId] = useState<string | null>(null);
  const [commentsByPost, setCommentsByPost] = useState<Record<string, CommunityComment[]>>({});
  const [commentDraft, setCommentDraft] = useState('');

  // Report modal state
  const [reportingPost, setReportingPost] = useState<CommunityPost | null>(null);
  const [reportReason, setReportReason] = useState('Spam or misleading link');
  const [reportDetails, setReportDetails] = useState('');
  const [reportSent, setReportSent] = useState(false);

  const loadPosts = async () => {
    setLoading(true);
    try {
      const q = query(
        collection(db, 'communityPosts'),
        where('status', '==', 'active'),
        orderBy('createdAt', 'desc'),
        limit(40)
      );
      const snap = await getDocs(q);
      const loaded = snap.docs.map((d) => d.data() as CommunityPost);
      setPosts(loaded);

      // Check like status for loaded posts
      const likeChecks = await Promise.all(
        loaded.slice(0, 20).map(async (p) => {
          const likeSnap = await getDoc(doc(db, 'communityPosts', p.id, 'likes', profile.uid));
          return [p.id, likeSnap.exists()] as const;
        })
      );
      setLikedIds(Object.fromEntries(likeChecks));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'communityPosts');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadPosts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile.uid]);

  const filteredPosts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return posts.filter((p) => {
      if (typeFilter !== 'all' && p.postType !== typeFilter) return false;
      if (
        q &&
        !p.title.toLowerCase().includes(q) &&
        !p.body.toLowerCase().includes(q) &&
        !p.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [posts, search, typeFilter]);

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!title.trim() || !body.trim()) {
      setError('Title and message body are required.');
      return;
    }
    if (linkUrl.trim() && !isSafeHttpUrl(linkUrl.trim())) {
      setError('Link URL must begin with http:// or https://');
      return;
    }

    setSubmitting(true);
    try {
      const id = createSafeId('post');
      await setDoc(doc(db, 'communityPosts', id), {
        id,
        authorId: profile.uid,
        authorName: profile.displayName,
        authorCollege: profile.collegeName || '',
        postType,
        category,
        title: title.trim().slice(0, 160),
        body: body.trim().slice(0, 2500),
        linkUrl: linkUrl.trim().slice(0, 400),
        likesCount: 0,
        commentsCount: 0,
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setTitle('');
      setBody('');
      setLinkUrl('');
      setShowComposer(false);
      await loadPosts();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'communityPosts');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleLike = async (post: CommunityPost) => {
    const alreadyLiked = Boolean(likedIds[post.id]);
    const postRef = doc(db, 'communityPosts', post.id);
    const likeRef = doc(db, 'communityPosts', post.id, 'likes', profile.uid);

    try {
      const batch = writeBatch(db);
      if (alreadyLiked) {
        batch.delete(likeRef);
        batch.update(postRef, {
          likesCount: Math.max(0, post.likesCount - 1),
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(likeRef, {
          userId: profile.uid,
          createdAt: serverTimestamp(),
        });
        batch.update(postRef, {
          likesCount: post.likesCount + 1,
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();

      setLikedIds((prev) => ({ ...prev, [post.id]: !alreadyLiked }));
      setPosts((prev) =>
        prev.map((p) =>
          p.id === post.id
            ? { ...p, likesCount: alreadyLiked ? Math.max(0, p.likesCount - 1) : p.likesCount + 1 }
            : p
        )
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `communityPosts/${post.id}/likes`);
    }
  };

  const handleToggleComments = async (postId: string) => {
    if (openCommentsPostId === postId) {
      setOpenCommentsPostId(null);
      return;
    }
    setOpenCommentsPostId(postId);
    try {
      const q = query(
        collection(db, 'communityPosts', postId, 'comments'),
        where('status', '==', 'active'),
        orderBy('createdAt', 'asc'),
        limit(30)
      );
      const snap = await getDocs(q);
      setCommentsByPost((prev) => ({
        ...prev,
        [postId]: snap.docs.map((d) => d.data() as CommunityComment),
      }));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, `communityPosts/${postId}/comments`);
    }
  };

  const handleAddComment = async (post: CommunityPost) => {
    if (!commentDraft.trim()) return;
    try {
      const commentId = createSafeId('cmt');
      const batch = writeBatch(db);
      batch.set(doc(db, 'communityPosts', post.id, 'comments', commentId), {
        id: commentId,
        authorId: profile.uid,
        authorName: profile.displayName,
        body: commentDraft.trim().slice(0, 1000),
        status: 'active',
        createdAt: serverTimestamp(),
      });
      batch.update(doc(db, 'communityPosts', post.id), {
        commentsCount: post.commentsCount + 1,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();

      const newComment: CommunityComment = {
        id: commentId,
        authorId: profile.uid,
        authorName: profile.displayName,
        body: commentDraft.trim(),
        status: 'active',
      };
      setCommentsByPost((prev) => ({
        ...prev,
        [post.id]: [...(prev[post.id] || []), newComment],
      }));
      setPosts((prev) =>
        prev.map((p) => (p.id === post.id ? { ...p, commentsCount: p.commentsCount + 1 } : p))
      );
      setCommentDraft('');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `communityPosts/${post.id}/comments`);
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportingPost) return;
    try {
      const repId = createSafeId('rep');
      await setDoc(doc(db, 'moderationReports', repId), {
        id: repId,
        reporterId: profile.uid,
        targetType: 'post',
        targetId: reportingPost.id,
        reason: reportReason,
        details: reportDetails.trim().slice(0, 1000),
        status: 'open',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setReportSent(true);
      setReportDetails('');
      setTimeout(() => {
        setReportingPost(null);
        setReportSent(false);
      }, 1500);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'moderationReports');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#111827]">Student Community</h1>
          <p className="text-sm text-slate-600 mt-1">
            Share helpful resources, showcase completed projects, ask questions, and support peers.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowComposer((v) => !v)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium bg-[#7057E8] text-white rounded-lg hover:bg-[#5f46d8] whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>{showComposer ? 'Close Composer' : 'New Post'}</span>
        </button>
      </div>

      {showComposer && (
        <form
          onSubmit={handleCreatePost}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <h2 className="text-base font-bold text-[#111827]">Share with Peers</h2>
          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Post Type</label>
              <select
                value={postType}
                onChange={(e) => setPostType(e.target.value as CommunityPost['postType'])}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="resource">Useful Resource</option>
                <option value="project">Completed Project</option>
                <option value="question">Question / Doubt</option>
                <option value="experience">Learning Experience</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="Programming">Programming</option>
                <option value="Data Science">Data Science</option>
                <option value="Design">Design</option>
                <option value="Interview Preparation">Interview Preparation</option>
                <option value="Career Development">Career Development</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., How I structured my first SQL portfolio project"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Details *</label>
            <textarea
              rows={3}
              required
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Share key takeaways, challenges, or your question..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Resource or Project Link (optional)
            </label>
            <input
              type="url"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowComposer(false)}
              className="px-4 py-2 text-sm text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium bg-[#111827] text-white rounded-lg hover:bg-slate-800"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Publish Post</span>
            </button>
          </div>
        </form>
      )}

      {/* Search & Filter */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search posts, resources, and peer questions..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
        >
          <option value="all">All Post Types</option>
          <option value="resource">Resources</option>
          <option value="project">Projects</option>
          <option value="question">Questions</option>
          <option value="experience">Experiences</option>
        </select>
      </div>

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
          Loading community feed...
        </div>
      ) : filteredPosts.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
          <p className="text-sm font-semibold text-[#111827]">No community posts yet</p>
          <p className="text-xs text-slate-500 mt-1">
            Be the first to share a useful resource, completed project, or question!
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredPosts.map((post) => {
            const isLiked = Boolean(likedIds[post.id]);
            const comments = commentsByPost[post.id] || [];
            const commentsOpen = openCommentsPostId === post.id;

            return (
              <article
                key={post.id}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-3"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-xs text-slate-500 mb-1">
                      <span className="capitalize font-medium text-[#7057E8]">{post.postType}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{post.category}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{post.authorName}</span>
                      {post.authorCollege && (
                        <>
                          <span aria-hidden="true"> · </span>
                          <span>{post.authorCollege}</span>
                        </>
                      )}
                    </div>
                    <h3 className="text-base font-bold text-[#111827]">{post.title}</h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => setReportingPost(post)}
                    aria-label="Report post"
                    className="p-1.5 text-slate-400 hover:text-red-600 rounded"
                  >
                    <Flag className="w-3.5 h-3.5" />
                  </button>
                </div>

                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                  {post.body}
                </p>

                {isSafeHttpUrl(post.linkUrl) && (
                  <a
                    href={post.linkUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4299F5] hover:underline"
                  >
                    <span>Open shared link</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}

                <div className="pt-3 border-t border-slate-100 flex items-center gap-5 text-xs text-slate-600">
                  <button
                    type="button"
                    onClick={() => void handleToggleLike(post)}
                    className={`inline-flex items-center gap-1.5 font-medium ${
                      isLiked ? 'text-rose-600' : 'text-slate-600 hover:text-[#111827]'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
                    <span className="font-mono tabular-nums">{post.likesCount}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleToggleComments(post.id)}
                    className="inline-flex items-center gap-1.5 font-medium hover:text-[#111827]"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span className="font-mono tabular-nums">{post.commentsCount} Comments</span>
                  </button>
                </div>

                {commentsOpen && (
                  <div className="pt-3 border-t border-slate-100 space-y-3">
                    {comments.length === 0 ? (
                      <p className="text-xs text-slate-500">No comments yet.</p>
                    ) : (
                      <div className="space-y-2">
                        {comments.map((cmt) => (
                          <div
                            key={cmt.id}
                            className="p-3 bg-[#FAFAFE] border border-slate-200 rounded-lg text-xs"
                          >
                            <span className="font-semibold text-[#111827]">{cmt.authorName}: </span>
                            <span className="text-slate-700">{cmt.body}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={commentDraft}
                        onChange={(e) => setCommentDraft(e.target.value)}
                        placeholder="Write constructive peer feedback..."
                        className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                      />
                      <button
                        type="button"
                        onClick={() => void handleAddComment(post)}
                        className="px-3 py-1.5 text-xs font-medium bg-[#111827] text-white rounded-lg"
                      >
                        Reply
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Report Modal */}
      {reportingPost && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleReportSubmit}
            className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4"
          >
            <h3 className="text-base font-bold text-[#111827]">Report Content for Moderation</h3>
            <p className="text-xs text-slate-600 truncate">Post: {reportingPost.title}</p>
            {reportSent ? (
              <p className="text-xs text-emerald-700 font-medium">
                Report submitted to CareerLift administrators. Thank you!
              </p>
            ) : (
              <>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Reason</label>
                  <select
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Spam or misleading link">Spam or misleading link</option>
                    <option value="Inappropriate or disrespectful">
                      Inappropriate or disrespectful
                    </option>
                    <option value="Broken or unsafe URL">Broken or unsafe URL</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Additional Context
                  </label>
                  <textarea
                    rows={2}
                    value={reportDetails}
                    onChange={(e) => setReportDetails(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setReportingPost(null)}
                    className="px-3 py-1.5 text-xs text-slate-600"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 text-xs font-medium bg-red-600 text-white rounded-lg"
                  >
                    Submit Report
                  </button>
                </div>
              </>
            )}
          </form>
        </div>
      )}
    </div>
  );
};
