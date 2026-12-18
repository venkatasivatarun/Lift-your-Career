import React, { useState } from 'react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { CheckCircle2, Copy, Eye, Globe, Loader2, Lock } from 'lucide-react';
import { db, handleFirestoreError, isSafeHttpUrl, OperationType } from '../../lib/firebase';
import type { ProjectSubmission, PublicPortfolio, SkillAssessment, UserProfile } from '../../types';

interface DigitalPortfolioHubProps {
  profile: UserProfile;
  skills: SkillAssessment[];
  projects: ProjectSubmission[];
  portfolio: PublicPortfolio | null;
  onPortfolioSaved: (p: PublicPortfolio) => void;
  onOpenPublicPreview: (slug: string) => void;
}

function makeDefaultSlug(name: string, uid: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 24);
  const suffix = uid.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5) || 'dev';
  return `${base || 'student'}-${suffix}`;
}

export const DigitalPortfolioHub: React.FC<DigitalPortfolioHubProps> = ({
  profile,
  skills,
  projects,
  portfolio,
  onPortfolioSaved,
  onOpenPublicPreview,
}) => {
  const [slug, setSlug] = useState(
    portfolio?.slug || makeDefaultSlug(profile.displayName, profile.uid)
  );
  const [isPublic, setIsPublic] = useState(portfolio?.isPublic ?? false);
  const [fullName, setFullName] = useState(portfolio?.fullName || profile.displayName);
  const [headline, setHeadline] = useState(
    portfolio?.headline || `Aspiring ${profile.careerGoal || 'Software & Data Professional'}`
  );
  const [careerObjective, setCareerObjective] = useState(
    portfolio?.careerObjective ||
      profile.bio ||
      `Focused on building practical projects and verified proficiency toward ${
        profile.careerGoal || 'career readiness'
      }.`
  );
  const [college, setCollege] = useState(
    portfolio?.college ||
      [profile.collegeName, profile.degree, profile.branch].filter(Boolean).join(' · ')
  );
  const [skillsText, setSkillsText] = useState(
    (portfolio?.skills || skills.map((s) => s.skillName)).join(', ')
  );
  const [projectsText, setProjectsText] = useState(
    (portfolio?.projects || projects.map((p) => `${p.title} (${p.careerTrack})`)).join('\n')
  );
  const [certificationsText, setCertificationsText] = useState(
    (portfolio?.certifications || []).join('\n')
  );
  const [githubUrl, setGithubUrl] = useState(portfolio?.githubUrl || profile.githubUrl || '');
  const [linkedinUrl, setLinkedinUrl] = useState(
    portfolio?.linkedinUrl || profile.linkedinUrl || ''
  );
  const [contactNote, setContactNote] = useState(portfolio?.contactNote || '');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedOk, setSavedOk] = useState(false);
  const [copied, setCopied] = useState(false);

  const normalizedSlug = slug
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/--+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 64);

  const shareUrl = `${window.location.origin}/?portfolio=${normalizedSlug}`;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSavedOk(false);

    if (normalizedSlug.length < 3) {
      setError('Portfolio URL slug must be at least 3 lowercase letters or digits.');
      return;
    }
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
      const payload: PublicPortfolio = {
        slug: normalizedSlug,
        ownerId: profile.uid,
        isPublic,
        fullName: fullName.trim().slice(0, 100) || profile.displayName,
        headline: headline.trim().slice(0, 160) || 'Student Portfolio',
        careerObjective: careerObjective.trim().slice(0, 600),
        college: college.trim().slice(0, 150),
        skills: skillsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 20),
        projects: projectsText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 12),
        certifications: certificationsText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 12),
        githubUrl: githubUrl.trim().slice(0, 300),
        linkedinUrl: linkedinUrl.trim().slice(0, 300),
        contactNote: contactNote.trim().slice(0, 200),
      };

      await setDoc(doc(db, 'publicPortfolios', normalizedSlug), {
        ...payload,
        createdAt: portfolio?.createdAt || serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      onPortfolioSaved(payload);
      setSavedOk(true);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `publicPortfolios/${normalizedSlug}`);
    } finally {
      setSaving(false);
    }
  };

  const handleCopyLink = async () => {
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#111827]">Digital Career Portfolio</h1>
          <p className="text-sm text-slate-600 mt-1">
            Compile your skills, projects, and links into a clean, privacy-controlled public portfolio.
          </p>
        </div>
        {portfolio?.slug && (
          <button
            type="button"
            onClick={() => onOpenPublicPreview(portfolio.slug)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#111827] text-white rounded-lg hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Preview Live Portfolio</span>
          </button>
        )}
      </div>

      {/* Share & Privacy Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          {isPublic ? (
            <Globe className="w-5 h-5 text-emerald-600 shrink-0" />
          ) : (
            <Lock className="w-5 h-5 text-slate-400 shrink-0" />
          )}
          <div>
            <p className="text-sm font-semibold text-[#111827]">
              {isPublic ? 'Public Sharing Enabled' : 'Private Draft (Only You Can View)'}
            </p>
            <p className="text-xs font-mono text-slate-500 break-all">{shareUrl}</p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
              className="rounded border-slate-300 accent-[#7057E8]"
            />
            <span>Make public</span>
          </label>
          <button
            type="button"
            onClick={() => void handleCopyLink()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>{copied ? 'Copied' : 'Copy URL'}</span>
          </button>
        </div>
      </div>

      <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}
        {savedOk && (
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Portfolio saved to Cloud Firestore.</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Full Name *</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Headline *</label>
            <input
              type="text"
              required
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Unique URL Slug *
            </label>
            <input
              type="text"
              required
              disabled={Boolean(portfolio?.slug)}
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg disabled:bg-slate-50"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              College & Academic Summary
            </label>
            <input
              type="text"
              value={college}
              onChange={(e) => setCollege(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Public Contact Note (optional, e.g., preferred contact method)
            </label>
            <input
              type="text"
              value={contactNote}
              onChange={(e) => setContactNote(e.target.value)}
              placeholder="e.g., Open to Summer 2027 internships via LinkedIn"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Career Objective</label>
          <textarea
            rows={2}
            value={careerObjective}
            onChange={(e) => setCareerObjective(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Skills (comma-separated)
          </label>
          <input
            type="text"
            value={skillsText}
            onChange={(e) => setSkillsText(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Completed Projects (one per line)
            </label>
            <textarea
              rows={4}
              value={projectsText}
              onChange={(e) => setProjectsText(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Certifications & Achievements (one per line)
            </label>
            <textarea
              rows={4}
              value={certificationsText}
              onChange={(e) => setCertificationsText(e.target.value)}
              placeholder="e.g., NPTEL Problem Solving Through C&#10;Campus Hackathon Finalist"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">GitHub URL</label>
            <input
              type="url"
              value={githubUrl}
              onChange={(e) => setGithubUrl(e.target.value)}
              placeholder="https://github.com/..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">LinkedIn URL</label>
            <input
              type="url"
              value={linkedinUrl}
              onChange={(e) => setLinkedinUrl(e.target.value)}
              placeholder="https://linkedin.com/in/..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-[#7057E8] text-white rounded-lg hover:bg-[#5f46d8] disabled:opacity-60"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Save Portfolio</span>
          </button>
        </div>
      </form>
    </div>
  );
};
