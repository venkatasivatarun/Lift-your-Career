import React, { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { ArrowLeft, ExternalLink, Lock, ShieldCheck } from 'lucide-react';
import { db, isSafeHttpUrl } from '../lib/firebase';
import type { PublicPortfolio } from '../types';

interface PublicPortfolioViewProps {
  slug: string;
  onExit: () => void;
}

export const PublicPortfolioView: React.FC<PublicPortfolioViewProps> = ({ slug, onExit }) => {
  const [portfolio, setPortfolio] = useState<PublicPortfolio | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const snap = await getDoc(doc(db, 'publicPortfolios', slug));
        if (!active) return;
        if (!snap.exists()) {
          setError('Portfolio not found or currently set to private.');
        } else {
          setPortfolio(snap.data() as PublicPortfolio);
        }
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error && err.message.toLowerCase().includes('permission')
            ? 'This student portfolio is private.'
            : 'Unable to load this portfolio right now.'
        );
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [slug]);

  return (
    <div className="min-h-screen bg-[#FAFAFE] py-10 px-6">
      <div className="max-w-3xl mx-auto">
        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-[#111827] mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to CareerLift</span>
        </button>

        {loading ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
            Loading portfolio...
          </div>
        ) : error || !portfolio ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
            <Lock className="w-8 h-8 text-slate-400 mx-auto mb-3" />
            <h1 className="text-lg font-bold text-[#111827] mb-2">Portfolio Unavailable</h1>
            <p className="text-sm text-slate-600">{error}</p>
          </div>
        ) : (
          <article className="bg-white border border-slate-200 rounded-xl p-8 md:p-10 space-y-8">
            <header className="pb-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div>
                <p className="text-xs font-mono text-[#7057E8] mb-1">CareerLift Digital Portfolio</p>
                <h1 className="text-2xl md:text-3xl font-bold text-[#111827] mb-1">
                  {portfolio.fullName}
                </h1>
                <p className="text-base text-slate-700">{portfolio.headline}</p>
                {portfolio.college && (
                  <p className="text-xs text-slate-500 mt-1">{portfolio.college}</p>
                )}
              </div>
              <div className="flex items-center gap-3">
                {isSafeHttpUrl(portfolio.githubUrl) && (
                  <a
                    href={portfolio.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50"
                  >
                    <span>GitHub</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
                {isSafeHttpUrl(portfolio.linkedinUrl) && (
                  <a
                    href={portfolio.linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50"
                  >
                    <span>LinkedIn</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </header>

            {portfolio.careerObjective && (
              <section>
                <h2 className="text-sm font-semibold text-[#111827] mb-2">Career Objective</h2>
                <p className="text-sm text-slate-600 leading-relaxed">{portfolio.careerObjective}</p>
              </section>
            )}

            {portfolio.skills && portfolio.skills.length > 0 && (
              <section>
                <h2 className="text-sm font-semibold text-[#111827] mb-3">Skills</h2>
                <div className="flex flex-wrap gap-2 text-xs text-slate-700">
                  {portfolio.skills.map((skill, idx) => (
                    <span
                      key={idx}
                      className="px-3 py-1 bg-[#FAFAFE] border border-slate-200 rounded-md"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </section>
            )}

            {portfolio.projects && portfolio.projects.length > 0 && (
              <section>
                <h2 className="text-sm font-semibold text-[#111827] mb-3">Projects & Evidence</h2>
                <ul className="space-y-2.5">
                  {portfolio.projects.map((proj, idx) => (
                    <li
                      key={idx}
                      className="p-3.5 bg-[#FAFAFE] border border-slate-200 rounded-lg text-sm text-slate-700"
                    >
                      {proj}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {portfolio.certifications && portfolio.certifications.length > 0 && (
              <section>
                <h2 className="text-sm font-semibold text-[#111827] mb-3">
                  Certifications & Achievements
                </h2>
                <ul className="space-y-1.5 text-sm text-slate-600 list-disc pl-5">
                  {portfolio.certifications.map((cert, idx) => (
                    <li key={idx}>{cert}</li>
                  ))}
                </ul>
              </section>
            )}

            {portfolio.contactNote && (
              <footer className="pt-6 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
                <span>Contact: {portfolio.contactNote}</span>
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  Privacy-controlled profile
                </span>
              </footer>
            )}
          </article>
        )}
      </div>
    </div>
  );
};
