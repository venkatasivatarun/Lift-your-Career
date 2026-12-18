import React, { useEffect, useState } from 'react';
import { signOut } from 'firebase/auth';
import {
  collection,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  doc,
  where,
} from 'firebase/firestore';
import {
  BookOpen,
  Briefcase,
  Compass,
  FolderKanban,
  LayoutDashboard,
  Layers,
  LogOut,
  Menu,
  MessageSquare,
  Radar,
  Settings,
  Shield,
  Target,
  Users,
  X,
} from 'lucide-react';
import {
  auth,
  BOOTSTRAP_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { LANGUAGE_LABELS, t } from '../lib/i18n';
import type {
  AppLanguage,
  DailyTask,
  LearningResource,
  MentorMessage,
  OpportunityListing,
  OpportunityTracker,
  ProjectSubmission,
  PublicPortfolio,
  RoadmapWeek,
  SkillAssessment,
  UserProfile,
} from '../types';
import { DashboardOverview, type WorkspaceTab } from './dashboard/DashboardOverview';
import { SmartResourceHub } from './hubs/SmartResourceHub';
import { CareerCompass } from './hubs/CareerCompass';
import { SkillGapAnalyzer } from './hubs/SkillGapAnalyzer';
import { MyRoadmap } from './hubs/MyRoadmap';
import { PracticeProjectLab } from './hubs/PracticeProjectLab';
import { OpportunityRadar } from './hubs/OpportunityRadar';
import { DigitalPortfolioHub } from './hubs/DigitalPortfolioHub';
import { CareerLiftMentor } from './hubs/CareerLiftMentor';
import { StudentCommunity } from './hubs/StudentCommunity';
import { AdminConsole, ProfileSettings } from './hubs/ProfileAndAdmin';

interface WorkspaceShellProps {
  profile: UserProfile;
  onProfileUpdated: (updated: UserProfile) => void;
  onOpenPublicPreview: (slug: string) => void;
}

export const WorkspaceShell: React.FC<WorkspaceShellProps> = ({
  profile,
  onProfileUpdated,
  onOpenPublicPreview,
}) => {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [resources, setResources] = useState<LearningResource[]>([]);
  const [skills, setSkills] = useState<SkillAssessment[]>([]);
  const [roadmapWeeks, setRoadmapWeeks] = useState<RoadmapWeek[]>([]);
  const [dailyTasks, setDailyTasks] = useState<DailyTask[]>([]);
  const [projects, setProjects] = useState<ProjectSubmission[]>([]);
  const [trackers, setTrackers] = useState<OpportunityTracker[]>([]);
  const [mentorMessages, setMentorMessages] = useState<MentorMessage[]>([]);
  const [opportunities, setOpportunities] = useState<OpportunityListing[]>([]);
  const [portfolio, setPortfolio] = useState<PublicPortfolio | null>(null);

  const language: AppLanguage = profile.preferredLanguage || 'en';
  const isAdmin =
    profile.role === 'admin' || profile.email === BOOTSTRAP_ADMIN_EMAIL;

  const loadOpportunities = async () => {
    try {
      const snap = await getDocs(query(collection(db, 'opportunities'), limit(50)));
      setOpportunities(snap.docs.map((d) => d.data() as OpportunityListing));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'opportunities');
    }
  };

  useEffect(() => {
    const uid = profile.uid;
    if (!uid) return;

    const unsubs: Array<() => void> = [];

    unsubs.push(
      onSnapshot(
        query(collection(db, 'users', uid, 'resources'), orderBy('createdAt', 'desc'), limit(50)),
        (snap) => setResources(snap.docs.map((d) => d.data() as LearningResource)),
        (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/resources`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'users', uid, 'skills'), limit(30)),
        (snap) => setSkills(snap.docs.map((d) => d.data() as SkillAssessment)),
        (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/skills`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'users', uid, 'roadmapWeeks'), limit(24)),
        (snap) => setRoadmapWeeks(snap.docs.map((d) => d.data() as RoadmapWeek)),
        (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/roadmapWeeks`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'users', uid, 'dailyTasks'), orderBy('createdAt', 'desc'), limit(30)),
        (snap) => setDailyTasks(snap.docs.map((d) => d.data() as DailyTask)),
        (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/dailyTasks`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'users', uid, 'projects'), orderBy('createdAt', 'desc'), limit(30)),
        (snap) => setProjects(snap.docs.map((d) => d.data() as ProjectSubmission)),
        (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/projects`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'users', uid, 'opportunityTrackers'), limit(50)),
        (snap) => setTrackers(snap.docs.map((d) => d.data() as OpportunityTracker)),
        (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/opportunityTrackers`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'users', uid, 'mentorMessages'), orderBy('createdAt', 'asc'), limit(50)),
        (snap) => setMentorMessages(snap.docs.map((d) => d.data() as MentorMessage)),
        (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/mentorMessages`)
      )
    );

    void loadOpportunities();

    void (async () => {
      try {
        const pSnap = await getDocs(
          query(collection(db, 'publicPortfolios'), where('ownerId', '==', uid), limit(1))
        );
        if (!pSnap.empty) {
          setPortfolio(pSnap.docs[0].data() as PublicPortfolio);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'publicPortfolios');
      }
    })();

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [profile.uid]);

  const handleLanguageChange = async (lang: AppLanguage) => {
    onProfileUpdated({ ...profile, preferredLanguage: lang });
    try {
      await updateDoc(doc(db, 'users', profile.uid), {
        preferredLanguage: lang,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${profile.uid}`);
    }
  };

  const navItems: Array<{ id: WorkspaceTab; label: string; icon: React.ElementType }> = [
    { id: 'dashboard', label: t(language, 'tabDashboard'), icon: LayoutDashboard },
    { id: 'resources', label: t(language, 'tabResources'), icon: BookOpen },
    { id: 'compass', label: t(language, 'tabCompass'), icon: Compass },
    { id: 'skills', label: t(language, 'tabSkills'), icon: Target },
    { id: 'roadmap', label: t(language, 'tabRoadmap'), icon: Layers },
    { id: 'projects', label: t(language, 'tabProjects'), icon: FolderKanban },
    { id: 'opportunities', label: t(language, 'tabOpportunities'), icon: Radar },
    { id: 'portfolio', label: t(language, 'tabPortfolio'), icon: Briefcase },
    { id: 'mentor', label: t(language, 'tabMentor'), icon: MessageSquare },
    { id: 'community', label: t(language, 'tabCommunity'), icon: Users },
    { id: 'profile', label: t(language, 'tabProfile'), icon: Settings },
  ];

  if (isAdmin) {
    navItems.push({ id: 'admin', label: t(language, 'tabAdmin'), icon: Shield });
  }

  const activeNavLabel = navItems.find((n) => n.id === activeTab)?.label || 'Dashboard';

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="px-5 h-16 flex items-center gap-2.5 border-b border-slate-200 shrink-0">
        <svg
          width="24"
          height="24"
          viewBox="0 0 28 28"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <rect width="28" height="28" rx="7" fill="#111827" />
          <path d="M8 19L14 9L20 19H16.5L14 14.5L11.5 19H8Z" fill="#7057E8" />
          <circle cx="14" cy="9" r="2.2" fill="#4299F5" />
        </svg>
        <span className="text-base font-bold text-[#111827] font-display tracking-tight">
          CareerLift
        </span>
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                setMobileNavOpen(false);
              }}
              className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-lg transition-colors text-left ${
                active
                  ? 'bg-[#F5F3FF] text-[#111827] font-semibold'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-[#111827]'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#7057E8]' : 'text-slate-400'}`} />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-200 space-y-3">
        <div className="flex items-center gap-2.5 px-2">
          <img
            src="/src/assets/images/avatar_student_default_1797595583015.jpg"
            alt={profile.displayName}
            referrerPolicy="no-referrer"
            className="w-8 h-8 rounded-lg object-cover border border-slate-200 shrink-0"
          />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#111827] truncate">{profile.displayName}</p>
            <p className="text-[11px] text-slate-500 truncate">{profile.email}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void signOut(auth)}
          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>{t(language, 'signOut')}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAFAFE] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 bg-white border-r border-slate-200 shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] bg-white h-full border-r border-slate-200 z-10">
            <button
              type="button"
              aria-label="Close sidebar"
              onClick={() => setMobileNavOpen(false)}
              className="absolute top-4 right-3 p-1.5 text-slate-500"
            >
              <X className="w-4 h-4" />
            </button>
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open navigation"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-xs text-slate-500 flex items-center gap-2 truncate">
              <span className="font-medium text-slate-700">CareerLift</span>
              <span aria-hidden="true">/</span>
              <span className="font-semibold text-[#111827] truncate">{activeNavLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <select
              value={language}
              onChange={(e) => void handleLanguageChange(e.target.value as AppLanguage)}
              aria-label="Select interface language"
              className="text-xs px-2.5 py-1.5 border border-slate-200 rounded-lg bg-[#FAFAFE] text-slate-700"
            >
              {(['en', 'te', 'hi'] as AppLanguage[]).map((code) => (
                <option key={code} value={code}>
                  {LANGUAGE_LABELS[code]}
                </option>
              ))}
            </select>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-[1200px] w-full mx-auto">
          {activeTab === 'dashboard' && (
            <DashboardOverview
              profile={profile}
              language={language}
              resources={resources}
              skills={skills}
              roadmapWeeks={roadmapWeeks}
              dailyTasks={dailyTasks}
              projects={projects}
              trackers={trackers}
              portfolio={portfolio}
              onNavigate={setActiveTab}
            />
          )}
          {activeTab === 'resources' && (
            <SmartResourceHub profile={profile} language={language} resources={resources} />
          )}
          {activeTab === 'compass' && (
            <CareerCompass
              profile={profile}
              language={language}
              onProfileUpdated={onProfileUpdated}
            />
          )}
          {activeTab === 'skills' && (
            <SkillGapAnalyzer profile={profile} language={language} skills={skills} />
          )}
          {activeTab === 'roadmap' && (
            <MyRoadmap
              profile={profile}
              language={language}
              roadmapWeeks={roadmapWeeks}
              dailyTasks={dailyTasks}
              skills={skills}
              resources={resources}
            />
          )}
          {activeTab === 'projects' && (
            <PracticeProjectLab profile={profile} language={language} submissions={projects} />
          )}
          {activeTab === 'opportunities' && (
            <OpportunityRadar
              profile={profile}
              opportunities={opportunities}
              trackers={trackers}
            />
          )}
          {activeTab === 'portfolio' && (
            <DigitalPortfolioHub
              profile={profile}
              skills={skills}
              projects={projects}
              portfolio={portfolio}
              onPortfolioSaved={setPortfolio}
              onOpenPublicPreview={onOpenPublicPreview}
            />
          )}
          {activeTab === 'mentor' && (
            <CareerLiftMentor profile={profile} language={language} messages={mentorMessages} />
          )}
          {activeTab === 'community' && <StudentCommunity profile={profile} />}
          {activeTab === 'profile' && (
            <ProfileSettings profile={profile} onProfileUpdated={onProfileUpdated} />
          )}
          {activeTab === 'admin' && (
            <AdminConsole
              profile={profile}
              opportunities={opportunities}
              onOpportunitiesChanged={loadOpportunities}
            />
          )}
        </main>
      </div>
    </div>
  );
};
