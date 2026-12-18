import { auth } from './firebase';
import type {
  AppLanguage,
  CareerCompassResponse,
  DiagnosticQuestion,
  LearningResource,
  ProjectFeedbackResult,
  ResourceUtilizationGuide,
  SkillGapRecommendation,
} from '../types';

async function postAi<T>(endpoint: string, body: Record<string, unknown>): Promise<T> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in to use CareerLift AI tools.');
  }
  const token = await user.getIdToken();
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export async function generateResourceGuide(
  resource: Pick<
    LearningResource,
    'title' | 'url' | 'resourceType' | 'category' | 'relatedSkill' | 'description' | 'difficulty' | 'costType' | 'personalNotes'
  >,
  userContext: {
    careerGoal: string;
    existingKnowledge: string;
    availableTime: string;
    targetDifficulty: string;
    language: AppLanguage;
  }
): Promise<ResourceUtilizationGuide> {
  return postAi<ResourceUtilizationGuide>('/api/ai/resource-guide', { resource, userContext });
}

export async function generateCareerCompass(params: {
  interests: string;
  currentBackground: string;
  unsureMode: boolean;
  language: AppLanguage;
}): Promise<CareerCompassResponse> {
  return postAi<CareerCompassResponse>('/api/ai/career-compass', params);
}

export async function generateSkillQuiz(params: {
  careerTrack: string;
  skills: Array<{ skillName: string }>;
  language: AppLanguage;
}): Promise<{ questions: DiagnosticQuestion[] }> {
  return postAi<{ questions: DiagnosticQuestion[] }>('/api/ai/skill-gap', {
    mode: 'generate_quiz',
    ...params,
  });
}

export async function analyzeSkillGaps(params: {
  careerTrack: string;
  skills: Array<{
    skillName: string;
    selfReportedLevel: number;
    verifiedLevel: number;
    requiredLevel: number;
    evidenceSource: string;
  }>;
  language: AppLanguage;
}): Promise<{ summary: string; recommendations: SkillGapRecommendation[] }> {
  return postAi<{ summary: string; recommendations: SkillGapRecommendation[] }>('/api/ai/skill-gap', {
    mode: 'analyze_gaps',
    ...params,
  });
}

export async function generateLearningRoadmap(params: {
  careerGoal: string;
  skillLevel: string;
  dailyMinutes: number;
  learningStyle: string;
  skillGaps: string[];
  savedResources: string[];
  completedCount: number;
  language: AppLanguage;
}): Promise<{
  roadmapTitle: string;
  adaptationNote: string;
  weeks: Array<{
    weekNumber: number;
    title: string;
    learningObjective: string;
    recommendedResource: string;
    estimatedHours: number;
    practicalTask: string;
    expectedOutcome: string;
  }>;
  todaysTasks: Array<{
    title: string;
    description: string;
    estimatedMinutes: number;
    relatedResource: string;
  }>;
}> {
  return postAi('/api/ai/roadmap', params);
}

export async function evaluateProjectSubmission(params: {
  projectTitle: string;
  category: string;
  careerTrack: string;
  rubricCriteria: string[];
  summary: string;
  githubUrl: string;
  deliverablesNotes: string;
  language: AppLanguage;
}): Promise<ProjectFeedbackResult> {
  return postAi<ProjectFeedbackResult>('/api/ai/project-feedback', params);
}

export async function sendMentorMessage(params: {
  message: string;
  history: Array<{ role: string; content: string }>;
  studentProfile: {
    displayName: string;
    careerGoal?: string;
    skillLevel?: string;
    dailyMinutes?: number;
  };
  language: AppLanguage;
}): Promise<{ reply: string }> {
  return postAi<{ reply: string }>('/api/ai/mentor', params);
}
