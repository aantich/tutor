import { Mongo } from 'meteor/mongo';

// ============================================================
// TypeScript Interfaces
// ============================================================

export type CEFRLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
export type TargetLanguage = 'de' | 'fr' | 'es';
export type SessionStatus = 'active' | 'completed' | 'abandoned';
export type TurnRole = 'user' | 'tutor';
export type ExerciseType = 'fill-blank' | 'multiple-choice' | 'translation' | 'free-response' | 'conjugation';
export type MessageType = 'text' | 'correction' | 'explanation' | 'exercise' | 'micro-lesson' | 'system';

export const LANGUAGE_NAMES: Record<TargetLanguage, string> = {
  de: 'German',
  fr: 'French',
  es: 'Spanish',
};

// ============================================================
// Learner Language Profile
// ============================================================

export interface LearnerLanguageProfile {
  _id?: string;
  userId: string;
  language: TargetLanguage;
  currentLevel: CEFRLevel;
  confidence: number; // 0-1 how confident we are in the level assessment
  interviewCompleted: boolean;
  interviewScore?: number;
  totalSessions: number;
  totalExercises: number;
  exerciseAccuracy: number; // 0-1
  streakDays: number;
  lastSessionAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

// ============================================================
// Tutoring Session
// ============================================================

export interface SessionGoal {
  type: 'conversation' | 'grammar' | 'vocabulary' | 'pronunciation' | 'mixed';
  description: string;
}

export interface SessionTopic {
  type: 'preset' | 'custom';
  value: string;
  category?: string;
}

export interface SessionScorecard {
  accuracyScore: number; // 0-100
  fluencyScore: number; // 0-100
  newWordsLearned: string[];
  grammarPointsCovered: string[];
  correctionsCount: number;
  exercisesCompleted: number;
  exercisesCorrect: number;
  levelRecommendation?: CEFRLevel;
  summary: string;
  nextSteps: string[];
}

export interface TutoringSession {
  _id?: string;
  userId: string;
  language: TargetLanguage;
  level: CEFRLevel;
  status: SessionStatus;
  topic: SessionTopic;
  goal: SessionGoal;
  scorecard?: SessionScorecard;
  turnsCount: number;
  voiceEnabled: boolean;
  startedAt: Date;
  endedAt?: Date;
  createdAt: Date;
}

// ============================================================
// Session Turn (individual messages)
// ============================================================

export interface TurnCorrection {
  original: string;
  corrected: string;
  explanation: string;
}

export interface Exercise {
  type: ExerciseType;
  prompt: string;
  options?: string[]; // for multiple-choice
  correctAnswer: string;
  hint?: string;
}

export interface ExerciseAttempt {
  answer: string;
  isCorrect: boolean;
  feedback: string;
}

export interface SessionTurn {
  _id?: string;
  sessionId: string;
  userId: string;
  role: TurnRole;
  messageType: MessageType;
  content: string;
  corrections?: TurnCorrection[];
  exercise?: Exercise;
  exerciseAttempt?: ExerciseAttempt;
  voiceUsed: boolean;
  sttConfidence?: number;
  timestamp: Date;
}

// ============================================================
// Level Interview
// ============================================================

export interface InterviewQuestion {
  question: string;
  userAnswer: string;
  assessment: string;
  score: number; // 0-10
}

export interface LevelInterview {
  _id?: string;
  userId: string;
  language: TargetLanguage;
  questions: InterviewQuestion[];
  inferredLevel: CEFRLevel;
  confidence: number;
  completedAt: Date;
  createdAt: Date;
}

// ============================================================
// User Report / Feedback
// ============================================================

export interface UserReport {
  _id?: string;
  userId: string;
  sessionId?: string;
  turnId?: string;
  type: 'bug' | 'inappropriate' | 'incorrect' | 'feedback';
  description: string;
  resolved: boolean;
  createdAt: Date;
}

// ============================================================
// MongoDB Collections
// ============================================================

export const LearnerProfilesCollection = new Mongo.Collection<LearnerLanguageProfile>('learnerProfiles');
export const TutoringSessionsCollection = new Mongo.Collection<TutoringSession>('tutoringSessions');
export const SessionTurnsCollection = new Mongo.Collection<SessionTurn>('sessionTurns');
export const LevelInterviewsCollection = new Mongo.Collection<LevelInterview>('levelInterviews');
export const UserReportsCollection = new Mongo.Collection<UserReport>('userReports');
