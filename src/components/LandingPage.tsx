import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Compass,
  FolderKanban,
  Globe,
  Layers,
  LineChart,
  Menu,
  Radar,
  ShieldCheck,
  Target,
  X,
} from 'lucide-react';
import { LANGUAGE_LABELS, t } from '../lib/i18n';
import type { AppLanguage } from '../types';

interface LandingPageProps {
  language: AppLanguage;
  onChangeLanguage: (lang: AppLanguage) => void;
  onOpenAuth: (mode: 'login' | 'register') => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  language,
  onChangeLanguage,
  onOpenAuth,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [legalModal, setLegalModal] = useState<'privacy' | 'terms' | 'contact' | null>(null);

  return (
    <div className="min-h-screen bg-[#FAFAFE] text-slate-900">
      {/* Top Navigation Bar — 3-zone contract */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200/80">
        <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#home"
            className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-[#111827] whitespace-nowrap shrink-0 font-display"
          >
            <svg
              width="26"
              height="26"
              viewBox="0 0 28 28"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <rect width="28" height="28" rx="7" fill="#111827" />
              <path
                d="M8 19L14 9L20 19H16.5L14 14.5L11.5 19H8Z"
                fill="#7057E8"
              />
              <circle cx="14" cy="9" r="2.2" fill="#4299F5" />
            </svg>
            <span>CareerLift</span>
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a
              href="#home"
              className="hover:text-[#111827] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {t(language, 'navHome')}
            </a>
            <a
              href="#solution"
              className="hover:text-[#111827] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {t(language, 'navCareers')}
            </a>
            <a
              href="#features"
              className="hover:text-[#111827] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {t(language, 'navResources')}
            </a>
            <a
              href="#impact"
              className="hover:text-[#111827] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {t(language, 'navOpportunities')}
            </a>
            <a
              href="#about"
              className="hover:text-[#111827] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {t(language, 'navAbout')}
            </a>
          </nav>

          <div className="hidden md:flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="text-sm font-medium text-slate-700 hover:text-[#111827] transition-colors whitespace-nowrap shrink-0"
            >
              {t(language, 'navLogin')}
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('register')}
              className="px-4 py-2 text-sm font-medium text-white bg-[#7057E8] rounded-lg hover:bg-[#5f46d8] transition-colors whitespace-nowrap shrink-0"
            >
              {t(language, 'navGetStarted')}
            </button>
          </div>

          <button
            type="button"
            aria-label="Toggle navigation menu"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="md:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-t border-slate-200 px-6 py-4 space-y-3">
            <div className="flex flex-col gap-2 text-sm font-medium text-slate-700">
              <a href="#home" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                {t(language, 'navHome')}
              </a>
              <a href="#solution" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                {t(language, 'navCareers')}
              </a>
              <a href="#features" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                {t(language, 'navResources')}
              </a>
              <a href="#impact" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                {t(language, 'navOpportunities')}
              </a>
              <a href="#about" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                {t(language, 'navAbout')}
              </a>
            </div>
            <div className="pt-3 border-t border-slate-100 flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAuth('login');
                }}
                className="flex-1 py-2.5 text-sm font-medium text-slate-800 border border-slate-300 rounded-lg"
              >
                {t(language, 'navLogin')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAuth('register');
                }}
                className="flex-1 py-2.5 text-sm font-medium text-white bg-[#7057E8] rounded-lg"
              >
                {t(language, 'navGetStarted')}
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section id="home" className="pt-14 pb-12 md:pt-20 md:pb-16 bg-white border-b border-slate-200/80">
        <div className="max-w-[1200px] mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-medium text-[#7057E8] mb-3">
                CareerLift — Lift Your Career. Elevate Your Future.
              </p>
              <h1 className="text-[clamp(2.25rem,4vw,3.35rem)] font-bold tracking-tight text-[#111827] leading-[1.12] [text-wrap:balance] mb-5">
                {t(language, 'heroHeading')}
              </h1>
              <p className="text-base md:text-lg text-slate-600 leading-relaxed max-w-xl mb-8">
                {t(language, 'heroSubheading')}
              </p>

              <div className="flex flex-wrap items-center gap-3 mb-7">
                <button
                  type="button"
                  onClick={() => onOpenAuth('register')}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#111827] rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>{t(language, 'heroPrimaryCta')}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <a
                  href="#features"
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-slate-700 bg-[#F5F3FF] border border-[#7057E8]/20 rounded-lg hover:bg-[#ede9fe] transition-colors whitespace-nowrap shrink-0"
                >
                  {t(language, 'heroSecondaryCta')}
                </a>
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Globe className="w-3.5 h-3.5 text-slate-400" />
                <span>Language:</span>
                {(['en', 'te', 'hi'] as AppLanguage[]).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => onChangeLanguage(code)}
                    className={`px-2 py-1 rounded transition-colors ${
                      language === code
                        ? 'bg-[#111827] text-white font-medium'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {LANGUAGE_LABELS[code]}
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[300px] lg:min-h-[400px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100 relative">
                <img
                  src="/src/assets/images/hero_career_journey_1797595582246.jpg"
                  alt="University student organizing a structured career roadmap with laptop and study notes"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* 4-column structured workflow strip below hero split */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-12 pt-10 border-t border-slate-200">
            <div>
              <p className="text-xs font-mono text-[#7057E8] mb-1">01</p>
              <h3 className="text-sm font-semibold text-[#111827] mb-1">Smart Resource Guides</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Turn any YouTube playlist, PDF, or course link into focus topics, exercises, and a mini-project.
              </p>
            </div>
            <div>
              <p className="text-xs font-mono text-[#7057E8] mb-1">02</p>
              <h3 className="text-sm font-semibold text-[#111827] mb-1">Verified Skill Diagnostics</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Separate self-reported confidence from assessment-verified readiness before applying.
              </p>
            </div>
            <div>
              <p className="text-xs font-mono text-[#7057E8] mb-1">03</p>
              <h3 className="text-sm font-semibold text-[#111827] mb-1">Adaptive Weekly Roadmaps</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Realistic weekly plans and daily tasks shaped around your actual daily study minutes.
              </p>
            </div>
            <div>
              <p className="text-xs font-mono text-[#7057E8] mb-1">04</p>
              <h3 className="text-sm font-semibold text-[#111827] mb-1">Evidence-Backed Portfolios</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Submit real projects for rubric feedback and publish a shareable career portfolio URL.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Problem Section */}
      <section className="py-16 md:py-20 bg-[#FAFAFE]">
        <div className="max-w-[1200px] mx-auto px-6">
          <div className="max-w-2xl mb-10">
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-[#111827] [text-wrap:balance] mb-3">
              {t(language, 'problemHeading')}
            </h2>
            <p className="text-sm md:text-base text-slate-600 leading-relaxed">
              Students already have thousands of bookmarks, playlists, and PDFs. Without a system linking learning to execution, effort gets lost.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                num: '01',
                title: 'Too many resources, no clear direction.',
                desc: 'Dozens of saved playlists and tabs leave students unsure which resource actually fits their target role or where to begin.',
              },
              {
                num: '02',
                title: 'Learning without practical application.',
                desc: 'Watching tutorials passively creates false confidence unless paired with structured notes, exercises, and real projects.',
              },
              {
                num: '03',
                title: 'Missing career and internship opportunities.',
                desc: 'Relevant scholarships, free certifications, hackathons, and student programs pass unnoticed across fragmented portals.',
              },
              {
                num: '04',
                title: 'Difficulty identifying skill gaps.',
                desc: 'Students rarely know which technical or communication skills are holding them back from interview readiness.',
              },
            ].map((item) => (
              <div
                key={item.num}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between"
              >
                <div>
                  <span className="text-xs font-mono font-semibold text-[#7057E8]">{item.num}</span>
                  <h3 className="text-base font-semibold text-[#111827] mt-2 mb-2 leading-snug">
                    {item.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Solution Section */}
      <section id="solution" className="py-16 md:py-20 bg-white border-y border-slate-200/80">
        <div className="max-w-[1200px] mx-auto px-6">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-mono text-[#7057E8] tracking-wide mb-2">
              DISCOVER · PLAN · APPLY · ACHIEVE
            </p>
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-[#111827] [text-wrap:balance]">
              {t(language, 'solutionHeading')}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                step: '01. DISCOVER',
                title: 'Find your direction & best resources',
                body: 'Use Career Compass to explore technical and soft-skill expectations, then collect high-value courses, docs, and portals inside Smart Resource Hub.',
                icon: Compass,
              },
              {
                step: '02. PLAN',
                title: 'Map skill gaps into weekly execution',
                body: 'Run a diagnostic skill gap check and generate an adaptive 8-week roadmap tailored to your available daily minutes.',
                icon: Layers,
              },
              {
                step: '03. APPLY',
                title: 'Build projects & track opportunities',
                body: 'Convert every resource into mini-projects in the Practice Lab, get rubric-based AI feedback, and track internships or scholarships.',
                icon: FolderKanban,
              },
              {
                step: '04. ACHIEVE',
                title: 'Publish proof of your capabilities',
                body: 'Compile verified assessments, completed projects, and GitHub links into a clean shareable Digital Portfolio for employers.',
                icon: ShieldCheck,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="bg-[#FAFAFE] border border-slate-200 rounded-xl p-6">
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-xs font-mono font-semibold text-[#111827]">{item.step}</span>
                    <Icon className="w-4 h-4 text-[#7057E8]" />
                  </div>
                  <h3 className="text-base font-semibold text-[#111827] mb-2">{item.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{item.body}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Features Bento Grid */}
      <section id="features" className="py-16 md:py-20 bg-[#FAFAFE]">
        <div className="max-w-[1200px] mx-auto px-6">
          <div className="max-w-2xl mb-12">
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-[#111827] [text-wrap:balance] mb-3">
              {t(language, 'featuresHeading')}
            </h2>
            <p className="text-sm md:text-base text-slate-600 leading-relaxed">
              Every module works together on one persistent student workspace—no fragmented spreadsheets or generic link lists.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Marquee Feature: Smart Resource Utilization */}
            <div className="md:col-span-2 bg-white border border-slate-200 rounded-xl p-7 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 text-xs font-medium text-[#7057E8] mb-2">
                  <BookOpen className="w-4 h-4" />
                  <span>Core Engine · Smart Resource Hub</span>
                </div>
                <h3 className="text-xl font-bold text-[#111827] mb-2">
                  Smart Resource Utilization Assistant
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed max-w-2xl mb-5">
                  Save YouTube playlists, NPTEL/SWAYAM portals, GitHub repos, PDFs, or docs. CareerLift generates a structured learning guide—prerequisites, focus topics, what to skip for your goal, note-taking strategy, practice drills, and a mini-project.
                </p>
              </div>
              <div className="text-xs font-mono text-slate-500 pt-4 border-t border-slate-100">
                RESOURCE · OBJECTIVES · ACTION PLAN · PRACTICE · PROJECT · SKILL OUTCOME
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-7">
              <Compass className="w-5 h-5 text-[#4299F5] mb-3" />
              <h3 className="text-base font-semibold text-[#111827] mb-2">AI Career Guidance</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Explore realistic technical, tool, and interview requirements for Data Analytics, Software Engineering, AI, Cybersecurity, or UI/UX—with alternative path suggestions when unsure.
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-7">
              <Target className="w-5 h-5 text-[#7057E8] mb-3" />
              <h3 className="text-base font-semibold text-[#111827] mb-2">Skill Gap Analysis</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Compare self-reported vs. assessment-verified proficiency against role benchmarks using diagnostic quizzes and side-by-side comparison bars.
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-7">
              <Layers className="w-5 h-5 text-[#4299F5] mb-3" />
              <h3 className="text-base font-semibold text-[#111827] mb-2">Personalized Learning Roadmaps</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Generate week-by-week milestones and daily action tasks calibrated to your daily minutes, skill gaps, and saved resources.
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-7">
              <FolderKanban className="w-5 h-5 text-emerald-600 mb-3" />
              <h3 className="text-base font-semibold text-[#111827] mb-2">Project Recommendations</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Build coding challenges, case studies, and portfolio apps with explicit rubrics and structured AI evidence reviews.
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-7">
              <Radar className="w-5 h-5 text-[#7057E8] mb-3" />
              <h3 className="text-base font-semibold text-[#111827] mb-2">Opportunity Discovery</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Filter internships, scholarships, hackathons, and free certifications—bookmark and track application statuses in one place.
              </p>
            </div>

            <div className="md:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 sm:grid-cols-2 items-stretch">
              <div className="p-7 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 text-xs font-medium text-emerald-700 mb-2">
                    <Briefcase className="w-4 h-4" />
                    <span>Digital Portfolio & Progress Tracking</span>
                  </div>
                  <h3 className="text-lg font-bold text-[#111827] mb-2">
                    Show Employers Real Evidence, Not Just Certificates
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed mb-4">
                    Track weekly study streaks, completed milestones, and verified assessments—then publish a privacy-controlled public portfolio URL.
                  </p>
                </div>
                <div className="flex items-center gap-4 text-xs text-slate-500 pt-3 border-t border-slate-100">
                  <span className="inline-flex items-center gap-1">
                    <LineChart className="w-3.5 h-3.5" /> Progress Analytics
                  </span>
                  <span>·</span>
                  <span>Unique Shareable URL</span>
                </div>
              </div>
              <div className="min-h-[200px] bg-slate-100">
                <img
                  src="/src/assets/images/portfolio_showcase_1797595582618.jpg"
                  alt="Structured developer notebook and analytics workspace"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Social Impact Section */}
      <section id="impact" className="py-16 md:py-20 bg-white border-t border-slate-200/80">
        <div className="max-w-[1200px] mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-5">
              <div className="h-full min-h-[280px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                <img
                  src="/src/assets/images/impact_rural_access_1797595583011.jpg"
                  alt="Student studying in a sunlit regional library using notebook and mobile device"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
            <div className="lg:col-span-7 flex flex-col justify-center">
              <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-[#111827] [text-wrap:balance] mb-4">
                {t(language, 'impactHeading')}
              </h2>
              <p className="text-sm md:text-base text-slate-600 leading-relaxed mb-6">
                Quality mentorship shouldn&apos;t belong only to metro campuses. CareerLift is engineered for accessibility, clarity, and mobile usability across every region.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  {
                    title: 'Free Learning Resources',
                    desc: 'Prioritizes open-access courses, NPTEL/SWAYAM portals, and free documentation.',
                  },
                  {
                    title: 'Rural Student Accessibility',
                    desc: 'Clear step-by-step guidance without assuming insider industry connections.',
                  },
                  {
                    title: 'Regional Language Support',
                    desc: 'Built-in English, Telugu, and Hindi support across interfaces and AI coaching.',
                  },
                  {
                    title: 'Low-Bandwidth Friendly',
                    desc: 'Lightweight text-first layouts that stay fast on mobile data connections.',
                  },
                  {
                    title: 'Affordable Career Guidance',
                    desc: 'Structured career direction and rubric feedback accessible to every learner.',
                  },
                ].map((point) => (
                  <div key={point.title} className="border border-slate-200 rounded-lg p-4 bg-[#FAFAFE]">
                    <h3 className="text-sm font-semibold text-[#111827] mb-1">{point.title}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{point.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA Band */}
      <section className="py-14 bg-[#111827] text-white">
        <div className="max-w-[1200px] mx-auto px-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h2 className="text-2xl font-bold tracking-tight mb-2">
              Ready to turn your bookmarks into real career progress?
            </h2>
            <p className="text-sm text-slate-300 max-w-xl">
              Create your free student workspace in under two minutes and generate your first resource utilization plan and learning roadmap.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenAuth('register')}
            className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#111827] bg-white rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 self-start md:self-auto"
          >
            <span>{t(language, 'heroPrimaryCta')}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer id="about" className="bg-white border-t border-slate-200 py-12">
        <div className="max-w-[1200px] mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-8 border-b border-slate-200">
            <div className="md:col-span-2">
              <p className="text-base font-bold text-[#111827] font-display mb-2">CareerLift</p>
              <p className="text-sm text-slate-600 max-w-md leading-relaxed">
                Lift Your Career. Elevate Your Future. Helping students transform open learning resources into practical skills, projects, and verified career readiness.
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-[#111827] mb-3">Platform</p>
              <ul className="space-y-2 text-sm text-slate-600">
                <li>
                  <a href="#features" className="hover:text-[#111827]">
                    Features
                  </a>
                </li>
                <li>
                  <a href="#solution" className="hover:text-[#111827]">
                    How It Works
                  </a>
                </li>
                <li>
                  <a href="#impact" className="hover:text-[#111827]">
                    Social Impact
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <p className="text-xs font-semibold text-[#111827] mb-3">Support & Legal</p>
              <ul className="space-y-2 text-sm text-slate-600">
                <li>
                  <button
                    type="button"
                    onClick={() => setLegalModal('contact')}
                    className="hover:text-[#111827]"
                  >
                    Contact
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setLegalModal('privacy')}
                    className="hover:text-[#111827]"
                  >
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setLegalModal('terms')}
                    className="hover:text-[#111827]"
                  >
                    Terms & Conditions
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
            <p>© {new Date().getFullYear()} CareerLift. Built for student career readiness.</p>
            <div className="flex items-center gap-4">
              <a
                href="https://github.com"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-slate-800"
              >
                GitHub
              </a>
              <a
                href="https://www.linkedin.com"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-slate-800"
              >
                LinkedIn
              </a>
              <a
                href="https://x.com"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-slate-800"
              >
                X / Twitter
              </a>
            </div>
          </div>
        </div>
      </footer>

      {legalModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-[#111827]">
                {legalModal === 'privacy'
                  ? 'Privacy Policy'
                  : legalModal === 'terms'
                  ? 'Terms & Conditions'
                  : 'Contact CareerLift'}
              </h3>
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="p-1.5 text-slate-500 hover:text-slate-800 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="text-sm text-slate-600 space-y-3 leading-relaxed">
              {legalModal === 'privacy' && (
                <>
                  <p>
                    CareerLift stores your learning profile, saved resources, roadmaps, and project evidence privately under your authenticated account in Cloud Firestore.
                  </p>
                  <p>
                    Your public Digital Portfolio is only visible externally when you explicitly enable public sharing and choose a slug.
                  </p>
                </>
              )}
              {legalModal === 'terms' && (
                <>
                  <p>
                    AI-generated study plans, career guidance, and project rubric reviews are educational aids. CareerLift does not guarantee employment outcomes or issue accredited certifications.
                  </p>
                  <p>
                    Please use the Student Community respectfully and verify official deadlines directly on external opportunity portals.
                  </p>
                </>
              )}
              {legalModal === 'contact' && (
                <>
                  <p>
                    Have questions, campus partnership inquiries, or accessibility feedback? Reach the CareerLift team at{' '}
                    <span className="font-medium text-[#111827]">support@careerlift.edu</span>.
                  </p>
                  <p>
                    Students can also submit resource suggestions or report community issues directly inside the authenticated dashboard.
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
