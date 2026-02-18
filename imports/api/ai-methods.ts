import { Meteor } from 'meteor/meteor';
import { check, Match } from 'meteor/check';
import {
  TutoringSessionsCollection,
  SessionTurnsCollection,
  type TargetLanguage,
} from './collections';
import {
  createTutorResponse,
  conductInterview,
  generateScorecard,
  synthesizeSpeech,
  transcribeAudio,
} from './ai-service';

function requireUser(): string {
  const userId = Meteor.userId();
  if (!userId) throw new Meteor.Error('not-authorized');
  return userId;
}

Meteor.methods({
  // ============================================================
  // Chat with tutor
  // ============================================================
  async 'ai.chat'(sessionId: string, userMessage: string) {
    const userId = requireUser();
    check(sessionId, String);
    check(userMessage, String);

    if (userMessage.length > 2000) {
      throw new Meteor.Error('too-long', 'Message too long (max 2000 chars).');
    }

    const session = await TutoringSessionsCollection.findOneAsync(sessionId);
    if (!session || session.userId !== userId) {
      throw new Meteor.Error('not-found', 'Session not found.');
    }

    // Get conversation history
    const turns = await SessionTurnsCollection.find(
      { sessionId },
      { sort: { timestamp: 1 }, limit: 40 }
    ).fetchAsync();

    const history = turns.map((t) => ({
      role: t.role,
      content: t.content,
    }));

    // Save user message
    await Meteor.callAsync('session.addTurn', sessionId, 'user', 'text', userMessage);

    // Get AI response
    const response = await createTutorResponse(
      session.language,
      session.level,
      session.topic,
      session.goal,
      history,
      userMessage
    );

    // Save tutor response
    await Meteor.callAsync('session.addTurn', sessionId, 'tutor', response.messageType || 'text', response.message, {
      corrections: response.corrections,
      exercise: response.exercise,
    });

    return response;
  },

  // ============================================================
  // Interview
  // ============================================================
  async 'ai.interview'(
    language: TargetLanguage,
    questionIndex: number,
    previousAnswers: Array<{ question: string; answer: string }>
  ) {
    requireUser();
    check(language, Match.OneOf('de', 'fr', 'es'));
    check(questionIndex, Match.Integer);

    const result = await conductInterview(language, questionIndex, previousAnswers);
    return result;
  },

  // ============================================================
  // Generate session scorecard
  // ============================================================
  async 'ai.scorecard'(sessionId: string) {
    const userId = requireUser();
    check(sessionId, String);

    const session = await TutoringSessionsCollection.findOneAsync(sessionId);
    if (!session || session.userId !== userId) {
      throw new Meteor.Error('not-found', 'Session not found.');
    }

    const turns = await SessionTurnsCollection.find(
      { sessionId },
      { sort: { timestamp: 1 } }
    ).fetchAsync();

    const turnData = turns.map((t) => ({
      role: t.role,
      content: t.content,
      messageType: t.messageType,
      corrections: t.corrections,
    }));

    const scorecard = await generateScorecard(
      session.language,
      session.level,
      turnData,
      session.goal
    );

    // Save scorecard to session
    await Meteor.callAsync('session.end', sessionId, scorecard);

    return scorecard;
  },

  // ============================================================
  // Exercise answer check
  // ============================================================
  async 'ai.checkExercise'(
    sessionId: string,
    turnId: string,
    userAnswer: string
  ) {
    const userId = requireUser();
    check(sessionId, String);
    check(turnId, String);
    check(userAnswer, String);

    const turn = await SessionTurnsCollection.findOneAsync(turnId);
    if (!turn || turn.userId !== userId || !turn.exercise) {
      throw new Meteor.Error('not-found', 'Exercise not found.');
    }

    const exercise = turn.exercise;
    const isCorrect = userAnswer.trim().toLowerCase() === exercise.correctAnswer.trim().toLowerCase();

    const feedback = isCorrect
      ? 'Correct! Well done!'
      : `Not quite. The correct answer is: "${exercise.correctAnswer}"`;

    // Save attempt
    await SessionTurnsCollection.updateAsync(turnId, {
      $set: {
        exerciseAttempt: {
          answer: userAnswer,
          isCorrect,
          feedback,
        },
      },
    });

    return { isCorrect, feedback, correctAnswer: exercise.correctAnswer };
  },

  // ============================================================
  // TTS
  // ============================================================
  async 'ai.tts'(text: string, language: TargetLanguage) {
    requireUser();
    check(text, String);
    check(language, Match.OneOf('de', 'fr', 'es'));

    if (text.length > 1000) {
      throw new Meteor.Error('too-long', 'Text too long for TTS.');
    }

    const result = await synthesizeSpeech(text, language);
    // Return base64 encoded audio
    return {
      audio: result.audio.toString('base64'),
      format: result.format,
    };
  },

  // ============================================================
  // STT
  // ============================================================
  async 'ai.stt'(audioBase64: string, language: TargetLanguage) {
    requireUser();
    check(audioBase64, String);
    check(language, Match.OneOf('de', 'fr', 'es'));

    const audioBuffer = Buffer.from(audioBase64, 'base64');
    const result = await transcribeAudio(audioBuffer, language);
    return result;
  },
});
