export type AppLanguage = 'en' | 'te' | 'hi';

export type SkillLevel = 'beginner' | 'intermediate' | 'advanced';

export type UserRole = 'student' | 'admin';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  collegeName?: string;
  degree?: string;
  branch?: string;
  academicYear?: string;
  careerInterests?: string[];
  skillLevel?: SkillLevel;
  preferredLanguage: AppLanguage;
  dailyMinutes?: number;
  careerGoal?: string;
  bio?: string;
  githubUrl?: string;
  linkedinUrl?: string;
  onboardingCompleted: boolean;
  role: UserRole;
  status: 'active' | 'suspended';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type ResourceType =
  | 'youtube_video'
  | 'youtube_playlist'
  | 'online_course'
  | 'pdf'
  | 'website'
  | 'documentation'
  | 'coding_platform'
  | 'github_repo'
  | 'ai_tool'
  | 'govt_portal';

export type ResourceCategory =
  | 'Programming'
  | 'Data Science'
  | 'Communication'
  | 'Design'
  | 'Aptitude'
  | 'Interview Preparation'
  | 'Career Development'
  | 'Other';

export type ResourceStatus = 'planned' | 'in_progress' | 'completed' | 'archived';

export type PriorityLevel = 'high' | 'medium' | 'low';

export interface ResourceUtilizationGuide {
  isPreliminaryPlan: boolean;
  disclosureNote: string;
  whyUseful: string;
  learningObjectives: string[];
  prerequisites: string[];
  recommendedOrder: string[];
  focusTopics: string[];
  skipTopics: string[];
  noteTakingStrategy: string;
  practicalExercises: string[];
  miniProject: {
    title: string;
    goal: string;
    steps: string[];
  };
  skillOutcome: string;
}

export interface LearningResource {
  id: string;
  ownerId: string;
  title: string;
  url: string;
  resourceType: ResourceType;
  category: ResourceCategory;
  relatedSkill: string;
  description?: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  costType: 'Free' | 'Paid' | 'Freemium';
  personalNotes?: string;
  status: ResourceStatus;
  priority: PriorityLevel;
  utilizationSummary?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SkillAssessment {
  id: string;
  ownerId: string;
  skillName: string;
  careerTrack: string;
  selfReportedLevel: number;
  verifiedLevel: number;
  requiredLevel: number;
  priority: PriorityLevel;
  evidenceSource: 'self_reported' | 'assessment_verified';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DiagnosticQuestion {
  skillName: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface SkillGapRecommendation {
  skillName: string;
  gapPoints: number;
  priority: PriorityLevel;
  explanation: string;
  recommendedExercise: string;
  suggestedResourceType: string;
}

export interface RoadmapWeek {
  id: string;
  ownerId: string;
  weekNumber: number;
  title: string;
  careerGoal: string;
  learningObjective: string;
  recommendedResource?: string;
  estimatedHours: number;
  practicalTask: string;
  expectedOutcome: string;
  status: 'planned' | 'in_progress' | 'completed' | 'paused';
  scheduledDate?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DailyTask {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  estimatedMinutes: number;
  relatedResource?: string;
  completed: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ProjectSubmission {
  id: string;
  ownerId: string;
  title: string;
  category: string;
  careerTrack: string;
  summary?: string;
  githubUrl?: string;
  deliverablesNotes?: string;
  aiFeedback?: string;
  status: 'in_progress' | 'submitted' | 'reviewed';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ProjectFeedbackResult {
  reviewDisclaimer: string;
  overallSummary: string;
  rubricBreakdown: Array<{
    criterion: string;
    rating: 'Strong' | 'Developing' | 'Needs Work';
    observation: string;
    nextStep: string;
  }>;
  strengths: string[];
  improvements: string[];
  portfolioBullet: string;
}

export interface OpportunityListing {
  id: string;
  title: string;
  organization: string;
  category:
    | 'Internships'
    | 'Scholarships'
    | 'Hackathons'
    | 'Competitions'
    | 'Free Certifications'
    | 'Workshops'
    | 'Fellowships'
    | 'Student Programs'
    | 'Entry-level Jobs';
  eligibility: string;
  location: string;
  deadline: string;
  cost: string;
  applicationUrl: string;
  description: string;
  isDemo: boolean;
  createdBy?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OpportunityTracker {
  id: string;
  ownerId: string;
  opportunityId: string;
  title: string;
  organization?: string;
  category?: string;
  status: 'bookmarked' | 'applied' | 'interviewing' | 'accepted';
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PublicPortfolio {
  slug: string;
  ownerId: string;
  isPublic: boolean;
  fullName: string;
  headline: string;
  careerObjective?: string;
  college?: string;
  skills?: string[];
  projects?: string[];
  certifications?: string[];
  githubUrl?: string;
  linkedinUrl?: string;
  contactNote?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MentorMessage {
  id: string;
  ownerId: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt?: unknown;
}

export interface CommunityPost {
  id: string;
  authorId: string;
  authorName: string;
  authorCollege?: string;
  postType: 'resource' | 'project' | 'question' | 'experience';
  category: string;
  title: string;
  body: string;
  linkUrl?: string;
  likesCount: number;
  commentsCount: number;
  status: 'active' | 'flagged' | 'removed';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CommunityComment {
  id: string;
  authorId: string;
  authorName: string;
  body: string;
  status: 'active' | 'removed';
  createdAt?: unknown;
}

export interface ModerationReport {
  id: string;
  reporterId: string;
  targetType: 'post' | 'comment' | 'resource';
  targetId: string;
  reason: string;
  details?: string;
  status: 'open' | 'reviewed' | 'resolved';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ResourceReview {
  id: string;
  submitterId: string;
  submitterName: string;
  title: string;
  url: string;
  resourceType?: string;
  category: string;
  description?: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CareerCompassResponse {
  disclaimer: string;
  primaryRole: {
    title: string;
    explanation: string;
    technicalSkills: string[];
    softSkills: string[];
    beginnerPrerequisites: string[];
    recommendedTools: string[];
    industryExpectations: string;
    learningSequence: string[];
    suggestedProjects: string[];
    careerProgression: string[];
    interviewPrep: string[];
  };
  alternativeCareers: Array<{
    title: string;
    whyItFits: string;
    keySkills: string[];
    entryRole: string;
  }>;
}
