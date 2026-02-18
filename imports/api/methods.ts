import { Meteor } from 'meteor/meteor';
import { check, Match } from 'meteor/check';
import {
  LearnerProfilesCollection,
  TutoringSessionsCollection,
  SessionTurnsCollection,
  LevelInterviewsCollection,
  UserReportsCollection,
  type TargetLanguage,
  type CEFRLevel,
  type SessionGoal,
  type SessionTopic,
  type SessionTurn,
} from './collections';

// ============================================================
// Helper: require logged-in user
// ============================================================

function requireUser(): string {
  const userId = Meteor.userId();
  if (!userId) throw new Meteor.Error('not-authorized', 'You must be logged in.');
  return userId;
}

// ============================================================
// Learner Profile Methods
// ============================================================

Meteor.methods({
  async 'learnerProfile.create'(language: TargetLanguage): Promise<string> {
    const userId = requireUser();
    check(language, Match.OneOf('de', 'fr', 'es'));

    const existing = await LearnerProfilesCollection.findOneAsync({ userId, language });
    if (existing) return existing._id!;

    return await LearnerProfilesCollection.insertAsync({
      userId,
      language,
      currentLevel: 'A1',
      confidence: 0,
      interviewCompleted: false,
      totalSessions: 0,
      totalExercises: 0,
      exerciseAccuracy: 0,
      streakDays: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  },

  async 'learnerProfile.updateLevel'(language: TargetLanguage, level: CEFRLevel, confidence: number) {
    const userId = requireUser();
    check(language, Match.OneOf('de', 'fr', 'es'));
    check(level, Match.OneOf('A1', 'A2', 'B1', 'B2', 'C1', 'C2'));
    check(confidence, Number);

    await LearnerProfilesCollection.updateAsync(
      { userId, language },
      {
        $set: {
          currentLevel: level,
          confidence,
          interviewCompleted: true,
          updatedAt: new Date(),
        },
      }
    );
  },

  // ============================================================
  // Session Methods
  // ============================================================

  async 'session.create'(
    language: TargetLanguage,
    topic: SessionTopic,
    goal: SessionGoal
  ): Promise<string> {
    const userId = requireUser();
    check(language, Match.OneOf('de', 'fr', 'es'));
    check(topic, { type: Match.OneOf('preset', 'custom'), value: String, category: Match.Optional(String) });
    check(goal, { type: Match.OneOf('conversation', 'grammar', 'vocabulary', 'pronunciation', 'mixed'), description: String });

    const profile = await LearnerProfilesCollection.findOneAsync({ userId, language });
    const level = profile?.currentLevel || 'A1';

    // Close any active session for this user/language
    await TutoringSessionsCollection.updateAsync(
      { userId, language, status: 'active' },
      { $set: { status: 'abandoned', endedAt: new Date() } },
      { multi: true }
    );

    return await TutoringSessionsCollection.insertAsync({
      userId,
      language,
      level,
      status: 'active',
      topic,
      goal,
      turnsCount: 0,
      voiceEnabled: false,
      startedAt: new Date(),
      createdAt: new Date(),
    });
  },

  async 'session.addTurn'(
    sessionId: string,
    role: 'user' | 'tutor',
    messageType: string,
    content: string,
    extras?: Partial<SessionTurn>
  ): Promise<string> {
    const userId = requireUser();
    check(sessionId, String);
    check(role, Match.OneOf('user', 'tutor'));
    check(content, String);

    const session = await TutoringSessionsCollection.findOneAsync(sessionId);
    if (!session || session.userId !== userId) {
      throw new Meteor.Error('not-found', 'Session not found.');
    }

    await TutoringSessionsCollection.updateAsync(sessionId, {
      $inc: { turnsCount: 1 },
    });

    return await SessionTurnsCollection.insertAsync({
      sessionId,
      userId,
      role,
      messageType: messageType as any,
      content,
      voiceUsed: extras?.voiceUsed || false,
      sttConfidence: extras?.sttConfidence,
      corrections: extras?.corrections,
      exercise: extras?.exercise,
      exerciseAttempt: extras?.exerciseAttempt,
      timestamp: new Date(),
    });
  },

  async 'session.end'(sessionId: string, scorecard?: any) {
    const userId = requireUser();
    check(sessionId, String);

    const session = await TutoringSessionsCollection.findOneAsync(sessionId);
    if (!session || session.userId !== userId) {
      throw new Meteor.Error('not-found', 'Session not found.');
    }

    const update: any = {
      $set: {
        status: 'completed',
        endedAt: new Date(),
      },
    };

    if (scorecard) {
      update.$set.scorecard = scorecard;
    }

    await TutoringSessionsCollection.updateAsync(sessionId, update);

    // Update profile stats
    await LearnerProfilesCollection.updateAsync(
      { userId, language: session.language },
      {
        $inc: { totalSessions: 1 },
        $set: { lastSessionAt: new Date(), updatedAt: new Date() },
      }
    );
  },

  async 'session.setVoiceEnabled'(sessionId: string, enabled: boolean) {
    const userId = requireUser();
    check(sessionId, String);
    check(enabled, Boolean);

    await TutoringSessionsCollection.updateAsync(
      { _id: sessionId, userId },
      { $set: { voiceEnabled: enabled } }
    );
  },

  // ============================================================
  // Interview Methods
  // ============================================================

  async 'interview.save'(
    language: TargetLanguage,
    questions: any[],
    inferredLevel: CEFRLevel,
    confidence: number
  ): Promise<string> {
    const userId = requireUser();
    check(language, Match.OneOf('de', 'fr', 'es'));
    check(inferredLevel, Match.OneOf('A1', 'A2', 'B1', 'B2', 'C1', 'C2'));

    const interviewId = await LevelInterviewsCollection.insertAsync({
      userId,
      language,
      questions,
      inferredLevel,
      confidence,
      completedAt: new Date(),
      createdAt: new Date(),
    });

    // Update learner profile
    await Meteor.callAsync('learnerProfile.updateLevel', language, inferredLevel, confidence);

    return interviewId;
  },

  // ============================================================
  // Report Methods
  // ============================================================

  async 'report.create'(
    type: string,
    description: string,
    sessionId?: string,
    turnId?: string
  ): Promise<string> {
    const userId = requireUser();
    check(type, Match.OneOf('bug', 'inappropriate', 'incorrect', 'feedback'));
    check(description, String);

    return await UserReportsCollection.insertAsync({
      userId,
      sessionId,
      turnId,
      type: type as any,
      description,
      resolved: false,
      createdAt: new Date(),
    });
  },
});
