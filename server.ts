import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type NextFunction, type Request, type Response } from 'express';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Load Firebase projectId from firebase-applet-config.json for ID token verification
let FIREBASE_PROJECT_ID = '';
try {
  const cfgPath = path.resolve(__dirname, 'firebase-applet-config.json');
  if (fs.existsSync(cfgPath)) {
    const raw = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as { projectId?: string };
    FIREBASE_PROJECT_ID = raw.projectId || '';
  }
} catch {
  FIREBASE_PROJECT_ID = '';
}

// Server-side Gemini client using Interactions API
function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY_MISSING');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

// Cache Google public x509 certs for Firebase ID Token verification
let cachedCerts: Record<string, string> = {};
let certsExpireAt = 0;

async function getFirebasePublicCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (now < certsExpireAt && Object.keys(cachedCerts).length > 0) {
    return cachedCerts;
  }
  const resp = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com'
  );
  if (!resp.ok) {
    throw new Error(`Failed to fetch Firebase public keys (${resp.status})`);
  }
  const cacheControl = resp.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/);
  const maxAgeSec = maxAgeMatch ? Number(maxAgeMatch[1]) : 3600;
  cachedCerts = (await resp.json()) as Record<string, string>;
  certsExpireAt = now + maxAgeSec * 1000;
  return cachedCerts;
}

interface VerifiedAuthUser {
  uid: string;
  email?: string;
  emailVerified: boolean;
}

interface AuthenticatedRequest extends Request {
  authUser?: VerifiedAuthUser;
}

function decodeBase64Url(input: string): Buffer {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const pad = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4));
  return Buffer.from(normalized + pad, 'base64');
}

async function verifyFirebaseIdToken(token: string): Promise<VerifiedAuthUser> {
  const parts = token.split('.');
  if (parts.length !== 3) {
    throw new Error('Malformed JWT');
  }
  const [headerB64, payloadB64, sigB64] = parts;
  const header = JSON.parse(decodeBase64Url(headerB64).toString('utf8')) as {
    alg?: string;
    kid?: string;
  };
  const payload = JSON.parse(decodeBase64Url(payloadB64).toString('utf8')) as {
    aud?: string;
    iss?: string;
    sub?: string;
    exp?: number;
    iat?: number;
    email?: string;
    email_verified?: boolean;
  };

  if (header.alg !== 'RS256' || !header.kid) {
    throw new Error('Invalid token algorithm or key ID');
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (!payload.exp || payload.exp <= nowSec) {
    throw new Error('Token expired');
  }
  if (!payload.iat || payload.iat > nowSec + 300) {
    throw new Error('Token issued-at invalid');
  }
  if (!payload.sub || typeof payload.sub !== 'string' || payload.sub.length > 128) {
    throw new Error('Invalid token subject');
  }
  if (FIREBASE_PROJECT_ID) {
    if (payload.aud !== FIREBASE_PROJECT_ID) {
      throw new Error('Token audience mismatch');
    }
    if (payload.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`) {
      throw new Error('Token issuer mismatch');
    }
  }

  const certs = await getFirebasePublicCerts();
  const cert = certs[header.kid];
  if (!cert) {
    throw new Error('Unknown signing key');
  }

  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(`${headerB64}.${payloadB64}`);
  verifier.end();
  const signature = decodeBase64Url(sigB64);
  const valid = verifier.verify(cert, signature);
  if (!valid) {
    throw new Error('Invalid token signature');
  }

  return {
    uid: payload.sub,
    email: payload.email,
    emailVerified: Boolean(payload.email_verified),
  };
}

async function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Authentication required. Please sign in to use AI features.' });
      return;
    }
    const token = authHeader.slice(7).trim();
    if (!token) {
      res.status(401).json({ error: 'Missing authentication token.' });
      return;
    }
    req.authUser = await verifyFirebaseIdToken(token);
    next();
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Invalid authentication token';
    res.status(401).json({ error: `Authentication verification failed: ${msg}` });
  }
}

function getLanguageInstruction(lang?: string): string {
  if (lang === 'te') {
    return 'Respond in clear, simple Telugu (తెలుగు) using accessible everyday phrasing alongside standard technical terms in English where helpful.';
  }
  if (lang === 'hi') {
    return 'Respond in clear, simple Hindi (हिन्दी) using accessible everyday phrasing alongside standard technical terms in English where helpful.';
  }
  return 'Respond in clear, simple, practical English suitable for students from all backgrounds.';
}

function sanitizeText(val: unknown, maxLen = 1000): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function handleGeminiError(res: Response, err: unknown) {
  console.error('Gemini API Error:', err);
  if (err instanceof Error && err.message === 'GEMINI_API_KEY_MISSING') {
    res.status(503).json({
      error: 'Gemini API key is not configured on the server. Please add GEMINI_API_KEY in Settings > Secrets.',
      code: 'GEMINI_API_KEY_MISSING',
    });
    return;
  }
  const msg = err instanceof Error ? err.message : 'Unexpected AI service error';
  const status = msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')
    ? 429
    : msg.includes('403') || msg.includes('PERMISSION_DENIED')
    ? 403
    : 502;
  res.status(status).json({ error: msg });
}

async function createApp() {
  const app = express();
  app.set('trust proxy', true);
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
      firebaseConfigured: Boolean(FIREBASE_PROJECT_ID),
    });
  });

  // 1. Smart Resource Utilization Assistant
  app.post('/api/ai/resource-guide', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { resource, userContext } = req.body as {
        resource?: Record<string, unknown>;
        userContext?: Record<string, unknown>;
      };
      if (!resource || typeof resource.title !== 'string' || typeof resource.url !== 'string') {
        res.status(400).json({ error: 'Resource title and URL are required.' });
        return;
      }

      const title = sanitizeText(resource.title, 160);
      const url = sanitizeText(resource.url, 500);
      const resourceType = sanitizeText(resource.resourceType, 50);
      const category = sanitizeText(resource.category, 60);
      const relatedSkill = sanitizeText(resource.relatedSkill, 80);
      const description = sanitizeText(resource.description, 1000);
      const difficulty = sanitizeText(resource.difficulty, 30);
      const personalNotes = sanitizeText(resource.personalNotes, 3000);

      const careerGoal = sanitizeText(userContext?.careerGoal, 120) || 'General software & technical career readiness';
      const existingKnowledge = sanitizeText(userContext?.existingKnowledge, 200) || 'Beginner';
      const availableTime = sanitizeText(userContext?.availableTime, 100) || '60 minutes/day';
      const targetDifficulty = sanitizeText(userContext?.targetDifficulty, 40) || difficulty || 'Beginner';
      const language = sanitizeText(userContext?.language, 10);

      const hasDetailedUserNotes = personalNotes.length >= 60;
      const ai = getGeminiClient();

      const prompt = `Generate a structured, actionable Smart Resource Utilization Guide for a student.
Resource Metadata:
- Title: ${title}
- URL: ${url}
- Type: ${resourceType}
- Category: ${category}
- Related Skill: ${relatedSkill}
- Description: ${description || 'No description provided'}
- Resource Difficulty: ${difficulty}
- Student's Pasted Notes / Syllabus Material: ${personalNotes || 'None provided'}

Student Context:
- Career Goal: ${careerGoal}
- Existing Knowledge: ${existingKnowledge}
- Available Daily Time: ${availableTime}
- Target Difficulty: ${targetDifficulty}

CRITICAL HONESTY RULE:
You have NOT watched the video, opened external URLs, or parsed a remote PDF unless the student pasted notes above.
Set "isPreliminaryPlan" to ${!hasDetailedUserNotes}.
In "disclosureNote", clearly state that this is a preliminary study utilization plan generated from the resource title, type, description, and the student's provided notes/goals—without claiming to have directly watched or read external media.`;

      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: prompt,
        system_instruction: `You are the CareerLift Smart Resource Utilization Engine. Turn passive learning links into structured action plans: RESOURCE -> LEARNING OBJECTIVES -> ACTION PLAN -> PRACTICE -> PROJECT -> SKILL OUTCOME. ${getLanguageInstruction(language)}`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              isPreliminaryPlan: { type: 'boolean' },
              disclosureNote: { type: 'string' },
              whyUseful: { type: 'string' },
              learningObjectives: { type: 'array', items: { type: 'string' } },
              prerequisites: { type: 'array', items: { type: 'string' } },
              recommendedOrder: { type: 'array', items: { type: 'string' } },
              focusTopics: { type: 'array', items: { type: 'string' } },
              skipTopics: { type: 'array', items: { type: 'string' } },
              noteTakingStrategy: { type: 'string' },
              practicalExercises: { type: 'array', items: { type: 'string' } },
              miniProject: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  goal: { type: 'string' },
                  steps: { type: 'array', items: { type: 'string' } },
                },
                required: ['title', 'goal', 'steps'],
              },
              skillOutcome: { type: 'string' },
            },
            required: [
              'isPreliminaryPlan',
              'disclosureNote',
              'whyUseful',
              'learningObjectives',
              'prerequisites',
              'recommendedOrder',
              'focusTopics',
              'skipTopics',
              'noteTakingStrategy',
              'practicalExercises',
              'miniProject',
              'skillOutcome',
            ],
          },
        },
      });

      const parsed = JSON.parse(interaction.output_text || '{}');
      res.json(parsed);
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  // 2. Career Compass (AI Career Guidance)
  app.post('/api/ai/career-compass', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { interests, currentBackground, unsureMode, language } = req.body as {
        interests?: string;
        currentBackground?: string;
        unsureMode?: boolean;
        language?: string;
      };
      const cleanInterests = sanitizeText(interests, 400);
      if (!cleanInterests) {
        res.status(400).json({ error: 'Please describe your interests or career goals.' });
        return;
      }

      const ai = getGeminiClient();
      const prompt = `Student Query / Career Interests: "${cleanInterests}"
Background: "${sanitizeText(currentBackground, 300) || 'Undergraduate student'}"
Student unsure / exploring options: ${Boolean(unsureMode)}

Provide deep, realistic guidance on the best-fit primary career path AND 3 concrete alternative career paths they should consider.
CRITICAL RULE: Never guarantee employment, salary outcomes, or claim that AI can predict someone's career with certainty. Include an honest, grounded disclaimer.`;

      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: prompt,
        system_instruction: `You are CareerLift Career Compass, a practical career architect for students. Provide grounded technical, soft skill, tool, project, and interview preparation breakdowns without hype or false guarantees. ${getLanguageInstruction(language)}`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              disclaimer: { type: 'string' },
              primaryRole: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  explanation: { type: 'string' },
                  technicalSkills: { type: 'array', items: { type: 'string' } },
                  softSkills: { type: 'array', items: { type: 'string' } },
                  beginnerPrerequisites: { type: 'array', items: { type: 'string' } },
                  recommendedTools: { type: 'array', items: { type: 'string' } },
                  industryExpectations: { type: 'string' },
                  learningSequence: { type: 'array', items: { type: 'string' } },
                  suggestedProjects: { type: 'array', items: { type: 'string' } },
                  careerProgression: { type: 'array', items: { type: 'string' } },
                  interviewPrep: { type: 'array', items: { type: 'string' } },
                },
                required: [
                  'title',
                  'explanation',
                  'technicalSkills',
                  'softSkills',
                  'beginnerPrerequisites',
                  'recommendedTools',
                  'industryExpectations',
                  'learningSequence',
                  'suggestedProjects',
                  'careerProgression',
                  'interviewPrep',
                ],
              },
              alternativeCareers: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    title: { type: 'string' },
                    whyItFits: { type: 'string' },
                    keySkills: { type: 'array', items: { type: 'string' } },
                    entryRole: { type: 'string' },
                  },
                  required: ['title', 'whyItFits', 'keySkills', 'entryRole'],
                },
              },
            },
            required: ['disclaimer', 'primaryRole', 'alternativeCareers'],
          },
        },
      });

      res.json(JSON.parse(interaction.output_text || '{}'));
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  // 3. Skill Gap Analyzer (Diagnostic Quiz + Gap Recommendations)
  app.post('/api/ai/skill-gap', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { mode, careerTrack, skills, language } = req.body as {
        mode?: 'generate_quiz' | 'analyze_gaps';
        careerTrack?: string;
        skills?: Array<Record<string, unknown>>;
        language?: string;
      };
      const track = sanitizeText(careerTrack, 120) || 'Data Analyst';
      const ai = getGeminiClient();

      if (mode === 'generate_quiz') {
        const skillNames = (skills || []).map((s) => sanitizeText(s.skillName, 60)).filter(Boolean).slice(0, 6);
        const prompt = `Create a 5-question practical diagnostic assessment for the career track "${track}" covering these skills: ${skillNames.join(', ')}.
Each question must test real practical understanding (not trivia) with 4 clear choices and an explanation.`;

        const interaction = await ai.interactions.create({
          model: 'gemini-4-hydrogen',
          input: prompt,
          system_instruction: `You are a technical skill assessor. Generate fair, practical diagnostic questions so students can verify their actual skill readiness. ${getLanguageInstruction(language)}`,
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                questions: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      skillName: { type: 'string' },
                      question: { type: 'string' },
                      options: { type: 'array', items: { type: 'string' } },
                      correctIndex: { type: 'integer' },
                      explanation: { type: 'string' },
                    },
                    required: ['skillName', 'question', 'options', 'correctIndex', 'explanation'],
                  },
                },
              },
              required: ['questions'],
            },
          },
        });
        res.json(JSON.parse(interaction.output_text || '{}'));
        return;
      }

      const skillLines = (skills || []).slice(0, 10).map((s) => {
        const name = sanitizeText(s.skillName, 60);
        const selfLvl = Number(s.selfReportedLevel || 0);
        const verLvl = Number(s.verifiedLevel || 0);
        const reqLvl = Number(s.requiredLevel || 75);
        const src = sanitizeText(s.evidenceSource, 30);
        return `- ${name}: self-reported=${selfLvl}%, assessment-verified=${verLvl}% (${src}), required=${reqLvl}%`;
      });

      const prompt = `Analyze skill gaps for a student aiming for "${track}":
${skillLines.join('\n')}

Clearly distinguish self-reported proficiency from assessment-verified proficiency, prioritize the largest gaps, and give one concrete hands-on exercise per gap.`;

      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: prompt,
        system_instruction: `You are CareerLift Skill Gap Analyzer. Never invent proficiency scores; base recommendations strictly on the provided numbers. ${getLanguageInstruction(language)}`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              summary: { type: 'string' },
              recommendations: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    skillName: { type: 'string' },
                    gapPoints: { type: 'integer' },
                    priority: { type: 'string' },
                    explanation: { type: 'string' },
                    recommendedExercise: { type: 'string' },
                    suggestedResourceType: { type: 'string' },
                  },
                  required: [
                    'skillName',
                    'gapPoints',
                    'priority',
                    'explanation',
                    'recommendedExercise',
                    'suggestedResourceType',
                  ],
                },
              },
            },
            required: ['summary', 'recommendations'],
          },
        },
      });

      res.json(JSON.parse(interaction.output_text || '{}'));
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  // 4. Personalized AI Learning Roadmap
  app.post('/api/ai/roadmap', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const {
        careerGoal,
        skillLevel,
        dailyMinutes,
        learningStyle,
        skillGaps,
        savedResources,
        completedCount,
        language,
      } = req.body as {
        careerGoal?: string;
        skillLevel?: string;
        dailyMinutes?: number;
        learningStyle?: string;
        skillGaps?: string[];
        savedResources?: string[];
        completedCount?: number;
        language?: string;
      };

      const goal = sanitizeText(careerGoal, 120) || 'Data Analyst';
      const level = sanitizeText(skillLevel, 40) || 'beginner';
      const mins = Math.min(Math.max(Number(dailyMinutes) || 60, 15), 480);
      const style = sanitizeText(learningStyle, 80) || 'Hands-on projects + short videos';
      const gaps = (skillGaps || []).map((g) => sanitizeText(g, 80)).filter(Boolean).slice(0, 8);
      const resources = (savedResources || []).map((r) => sanitizeText(r, 120)).filter(Boolean).slice(0, 8);

      const ai = getGeminiClient();
      const prompt = `Build an 8-week personalized learning roadmap AND 3 concrete action tasks for today:
- Career Goal: ${goal}
- Current Skill Level: ${level}
- Daily Learning Time: ${mins} minutes/day
- Preferred Learning Style: ${style}
- Identified Skill Gaps: ${gaps.join(', ') || 'Core fundamentals'}
- Student's Saved Resources: ${resources.join(', ') || 'None saved yet'}
- Previously Completed Milestones: ${Number(completedCount) || 0}

Adapt the weekly hours realistically to ${mins} minutes/day (~${Math.round((mins * 7) / 60)} hrs/week) and reference saved resources where applicable.`;

      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: prompt,
        system_instruction: `You are CareerLift Roadmap Architect. Generate structured, realistic weekly milestones and daily tasks tailored to the student's daily time budget. ${getLanguageInstruction(language)}`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              roadmapTitle: { type: 'string' },
              adaptationNote: { type: 'string' },
              weeks: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    weekNumber: { type: 'integer' },
                    title: { type: 'string' },
                    learningObjective: { type: 'string' },
                    recommendedResource: { type: 'string' },
                    estimatedHours: { type: 'number' },
                    practicalTask: { type: 'string' },
                    expectedOutcome: { type: 'string' },
                  },
                  required: [
                    'weekNumber',
                    'title',
                    'learningObjective',
                    'recommendedResource',
                    'estimatedHours',
                    'practicalTask',
                    'expectedOutcome',
                  ],
                },
              },
              todaysTasks: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    title: { type: 'string' },
                    description: { type: 'string' },
                    estimatedMinutes: { type: 'integer' },
                    relatedResource: { type: 'string' },
                  },
                  required: ['title', 'description', 'estimatedMinutes', 'relatedResource'],
                },
              },
            },
            required: ['roadmapTitle', 'adaptationNote', 'weeks', 'todaysTasks'],
          },
        },
      });

      res.json(JSON.parse(interaction.output_text || '{}'));
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  // 5. Practice & Project Lab Rubric Feedback
  app.post('/api/ai/project-feedback', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { projectTitle, category, careerTrack, rubricCriteria, summary, githubUrl, deliverablesNotes, language } =
        req.body as {
          projectTitle?: string;
          category?: string;
          careerTrack?: string;
          rubricCriteria?: string[];
          summary?: string;
          githubUrl?: string;
          deliverablesNotes?: string;
          language?: string;
        };

      const title = sanitizeText(projectTitle, 160);
      const evidence = sanitizeText(summary, 2000);
      const notes = sanitizeText(deliverablesNotes, 3000);
      if (!title || (!evidence && !notes)) {
        res.status(400).json({ error: 'Please provide your project summary or deliverable notes for feedback.' });
        return;
      }

      const criteria = (rubricCriteria || [
        'Problem clarity & scope',
        'Technical execution & structure',
        'Documentation & reproducibility',
        'Career portfolio readiness',
      ])
        .map((c) => sanitizeText(c, 120))
        .slice(0, 6);

      const ai = getGeminiClient();
      const prompt = `Review this student project submission strictly against the explicit rubric based ONLY on the evidence provided below:
- Project Title: ${title}
- Category: ${sanitizeText(category, 60)}
- Career Track: ${sanitizeText(careerTrack, 100)}
- GitHub URL Provided: ${sanitizeText(githubUrl, 400) || 'Not provided'}
- Student Summary: ${evidence}
- Deliverables & Implementation Notes: ${notes}
- Evaluation Rubric Criteria: ${criteria.join(' | ')}

CRITICAL RULE: You have NOT cloned or executed the GitHub repository. Evaluate strictly from the submitted evidence. Clearly state in "reviewDisclaimer" that this is an AI-assisted rubric review and NOT an independently verified certification.`;

      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: prompt,
        system_instruction: `You are a constructive senior engineering & career mentor reviewing a student's project evidence against a rubric. Never fabricate code inspection or claim official certification. ${getLanguageInstruction(language)}`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              reviewDisclaimer: { type: 'string' },
              overallSummary: { type: 'string' },
              rubricBreakdown: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    criterion: { type: 'string' },
                    rating: { type: 'string' },
                    observation: { type: 'string' },
                    nextStep: { type: 'string' },
                  },
                  required: ['criterion', 'rating', 'observation', 'nextStep'],
                },
              },
              strengths: { type: 'array', items: { type: 'string' } },
              improvements: { type: 'array', items: { type: 'string' } },
              portfolioBullet: { type: 'string' },
            },
            required: [
              'reviewDisclaimer',
              'overallSummary',
              'rubricBreakdown',
              'strengths',
              'improvements',
              'portfolioBullet',
            ],
          },
        },
      });

      res.json(JSON.parse(interaction.output_text || '{}'));
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  // 6. CareerLift Mentor Chat
  app.post('/api/ai/mentor', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { message, history, studentProfile, language } = req.body as {
        message?: string;
        history?: Array<{ role: string; content: string }>;
        studentProfile?: Record<string, unknown>;
        language?: string;
      };
      const cleanMessage = sanitizeText(message, 2500);
      if (!cleanMessage) {
        res.status(400).json({ error: 'Message cannot be empty.' });
        return;
      }

      const profileSummary = studentProfile
        ? `Student Context: Name=${sanitizeText(studentProfile.displayName, 80)}, Goal=${sanitizeText(
            studentProfile.careerGoal,
            100
          )}, SkillLevel=${sanitizeText(studentProfile.skillLevel, 30)}, DailyTime=${Number(
            studentProfile.dailyMinutes || 60
          )} min/day.`
        : '';

      const historyText = (history || [])
        .slice(-8)
        .map((m) => `${m.role === 'assistant' ? 'Mentor' : 'Student'}: ${sanitizeText(m.content, 1000)}`)
        .join('\n');

      const ai = getGeminiClient();
      const prompt = `${profileSummary}
${historyText ? `Recent Conversation:\n${historyText}\n` : ''}
Student: ${cleanMessage}

Respond with specific, practical steps, realistic time blocks, concrete exercises, or resume/interview tactics. Avoid generic motivational fluff.`;

      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: prompt,
        system_instruction: `You are CareerLift Mentor, a practical career coach for college students. Give structured, actionable, concrete advice (daily schedules, practice tasks, resume phrasing, interview prep). Never promise guaranteed jobs. ${getLanguageInstruction(language)}`,
        store: false,
      });

      res.json({ reply: interaction.output_text || 'I could not generate a response right now. Please try again.' });
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CareerLift server listening on http://0.0.0.0:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start CareerLift server:', err);
  process.exit(1);
});
