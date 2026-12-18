import React, { useMemo, useState } from 'react';
import { deleteDoc, doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { Bookmark, ExternalLink, Info, Search } from 'lucide-react';
import { DEMO_OPPORTUNITIES } from '../../data/catalog';
import {
  createSafeId,
  db,
  handleFirestoreError,
  isSafeHttpUrl,
  OperationType,
} from '../../lib/firebase';
import type { OpportunityListing, OpportunityTracker, UserProfile } from '../../types';

interface OpportunityRadarProps {
  profile: UserProfile;
  opportunities: OpportunityListing[];
  trackers: OpportunityTracker[];
}

const OPP_CATEGORIES = [
  'All',
  'Internships',
  'Scholarships',
  'Hackathons',
  'Competitions',
  'Free Certifications',
  'Workshops',
  'Fellowships',
  'Student Programs',
  'Entry-level Jobs',
];

export const OpportunityRadar: React.FC<OpportunityRadarProps> = ({
  profile,
  opportunities,
  trackers,
}) => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);

  const combinedOpportunities = useMemo(() => {
    const ids = new Set(opportunities.map((o) => o.id));
    return [...opportunities, ...DEMO_OPPORTUNITIES.filter((d) => !ids.has(d.id))];
  }, [opportunities]);

  const trackerByOppId = useMemo(() => {
    const map = new Map<string, OpportunityTracker>();
    trackers.forEach((t) => map.set(t.opportunityId, t));
    return map;
  }, [trackers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return combinedOpportunities.filter((opp) => {
      if (category !== 'All' && opp.category !== category) return false;
      if (onlyBookmarked && !trackerByOppId.has(opp.id)) return false;
      if (
        q &&
        !opp.title.toLowerCase().includes(q) &&
        !opp.organization.toLowerCase().includes(q) &&
        !opp.description.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [combinedOpportunities, category, onlyBookmarked, search, trackerByOppId]);

  const handleBookmarkToggle = async (opp: OpportunityListing) => {
    const existing = trackerByOppId.get(opp.id);
    try {
      if (existing) {
        await deleteDoc(doc(db, 'users', profile.uid, 'opportunityTrackers', existing.id));
      } else {
        const id = createSafeId('opp');
        await setDoc(doc(db, 'users', profile.uid, 'opportunityTrackers', id), {
          id,
          ownerId: profile.uid,
          opportunityId: opp.id,
          title: opp.title.slice(0, 160),
          organization: opp.organization.slice(0, 120),
          category: opp.category,
          status: 'bookmarked',
          notes: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${profile.uid}/opportunityTrackers`);
    }
  };

  const handleStatusChange = async (
    tracker: OpportunityTracker,
    status: OpportunityTracker['status']
  ) => {
    try {
      await updateDoc(doc(db, 'users', profile.uid, 'opportunityTrackers', tracker.id), {
        status,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.UPDATE,
        `users/${profile.uid}/opportunityTrackers/${tracker.id}`
      );
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#111827]">Opportunity Radar</h1>
        <p className="text-sm text-slate-600 mt-1">
          Explore internships, scholarships, hackathons, and free certifications—bookmark and track your applications.
        </p>
      </div>

      <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
        <Info className="w-4 h-4 shrink-0 mt-0.5" />
        <span>
          Listings marked <strong>Demonstration Sample</strong> are illustrative placeholders because live external job/scholarship feeds are not connected. Always verify official deadlines and eligibility directly on the organization&apos;s website before applying.
        </span>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, organization, or eligibility..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
          >
            {OPP_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setOnlyBookmarked((v) => !v)}
            className={`px-3 py-2 text-xs font-medium rounded-lg border ${
              onlyBookmarked
                ? 'bg-[#111827] text-white border-[#111827]'
                : 'bg-white text-slate-700 border-slate-200'
            }`}
          >
            Bookmarked ({trackers.length})
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
          No opportunities match your current filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((opp) => {
            const tracker = trackerByOppId.get(opp.id);
            return (
              <div
                key={opp.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between space-y-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="text-xs text-slate-500">
                      <span>{opp.category}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{opp.location}</span>
                      {opp.isDemo && (
                        <>
                          <span aria-hidden="true"> · </span>
                          <span className="text-amber-700 font-medium">Demonstration Sample</span>
                        </>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleBookmarkToggle(opp)}
                      aria-label={tracker ? 'Remove bookmark' : 'Bookmark opportunity'}
                      className={`p-1.5 rounded-lg border ${
                        tracker
                          ? 'bg-[#F5F3FF] border-[#7057E8] text-[#7057E8]'
                          : 'border-slate-200 text-slate-400 hover:text-slate-700'
                      }`}
                    >
                      <Bookmark className="w-4 h-4" />
                    </button>
                  </div>

                  <h3 className="text-base font-bold text-[#111827] mb-1">{opp.title}</h3>
                  <p className="text-xs font-medium text-slate-700 mb-2">{opp.organization}</p>
                  <p className="text-xs text-slate-600 leading-relaxed mb-3">{opp.description}</p>

                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs bg-[#FAFAFE] border border-slate-200 rounded-lg p-3">
                    <div>
                      <dt className="text-slate-500">Eligibility</dt>
                      <dd className="text-slate-800 font-medium">{opp.eligibility}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Deadline</dt>
                      <dd className="text-slate-800 font-medium font-mono">{opp.deadline}</dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-slate-500">Cost</dt>
                      <dd className="text-slate-800 font-medium">{opp.cost}</dd>
                    </div>
                  </dl>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                  {tracker ? (
                    <select
                      value={tracker.status}
                      onChange={(e) =>
                        void handleStatusChange(
                          tracker,
                          e.target.value as OpportunityTracker['status']
                        )
                      }
                      aria-label="Application status"
                      className="text-xs px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white font-medium text-[#111827]"
                    >
                      <option value="bookmarked">Bookmarked</option>
                      <option value="applied">Applied</option>
                      <option value="interviewing">Interviewing</option>
                      <option value="accepted">Accepted</option>
                    </select>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void handleBookmarkToggle(opp)}
                      className="text-xs font-medium text-[#7057E8] hover:underline"
                    >
                      + Track Application
                    </button>
                  )}

                  {isSafeHttpUrl(opp.applicationUrl) && (
                    <a
                      href={opp.applicationUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-[#111827] text-white rounded-lg hover:bg-slate-800 whitespace-nowrap shrink-0"
                    >
                      <span>Official Link</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
