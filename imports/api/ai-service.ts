import { Meteor } from 'meteor/meteor';
import { Connector, Agent, Vendor, TextToSpeech, SpeechToText } from '@everworker/oneringai';
import type { CEFRLevel, TargetLanguage, SessionGoal, SessionTopic } from './collections';
import { LANGUAGE_NAMES } from './collections';

// ============================================================
// AI Service - wraps oneringai for all AI functionality
// ============================================================

let initialized = false;

export function initializeAI() {
  if (initialized) return;

  const settings = Meteor.settings?.private as any;
  const apiKey = settings?.openai?.apiKey || process.env.OPENAI_API_KEY;
  if (!apiKey) {
    console.warn('[AI Service] OpenAI API key not set. Add it to settings.json or OPENAI_API_KEY env var.');
    return;
  }

  Connector.create({
    name: 'openai',
    vendor: Vendor.OpenAI,
    auth: { type: 'api_key', apiKey },
  });

  // Optional: Anthropic connector
  const anthropicKey = settings?.anthropic?.apiKey || process.env.ANTHROPIC_API_KEY;
  if (anthropicKey) {
    Connector.create({
      name: 'anthropic',
      vendor: Vendor.Anthropic,
      auth: { type: 'api_key', apiKey: anthropicKey },
    });
  }

  initialized = true;
  console.log('[AI Service] Initialized successfully.');
}

// ============================================================
// Tutor Agent - main conversational agent
// ============================================================

function buildTutorInstructions(
  language: TargetLanguage,
  level: CEFRLevel,
  topic: SessionTopic,
  goal: SessionGoal
): string {
  const langName = LANGUAGE_NAMES[language];
  return `You are a friendly, encouraging ${langName} language tutor. Your student's current level is ${level} (CEFR scale).

SESSION CONTEXT:
- Topic: ${topic.value} (${topic.type})
- Goal: ${goal.description} (${goal.type})
- Target language: ${langName}
- UI language: English

CORE BEHAVIOR:
1. CONVERSATION: Engage the student in natural ${langName} conversation appropriate for their ${level} level.
2. CORRECTIONS: When the student makes errors, gently correct them. Format corrections clearly:
   - Point out the error
   - Provide the correct form
   - Give a brief explanation in English (for A1-B1) or ${langName} (for B2+)
3. MICRO-LESSONS: Periodically introduce brief grammar or vocabulary lessons relevant to the conversation. Keep them under 3 sentences.
4. EXERCISES: Create short exercises to reinforce what was discussed. Types: fill-in-the-blank, multiple-choice, translation, conjugation.
5. ENCOURAGEMENT: Be positive and supportive. Celebrate progress.

LEVEL ADAPTATION:
- A1-A2: Use simple sentences. Explain mostly in English. Provide translations.
- B1-B2: Mix ${langName} and English explanations. Increase complexity gradually.
- C1-C2: Conduct primarily in ${langName}. Focus on nuance, idioms, and advanced grammar.

RESPONSE FORMAT:
Always respond with valid JSON in this exact format:
{
  "message": "Your main response text (can include ${langName} and English)",
  "messageType": "text|correction|explanation|exercise|micro-lesson",
  "corrections": [{"original": "...", "corrected": "...", "explanation": "..."}],
  "exercise": null or {"type": "fill-blank|multiple-choice|translation|free-response|conjugation", "prompt": "...", "options": ["..."], "correctAnswer": "...", "hint": "..."},
  "levelAdjustment": null or "up" or "down",
  "vocabularyHighlights": ["word1", "word2"]
}

SAFETY:
- Stay on topic (language learning)
- Redirect inappropriate requests politely
- Do not discuss harmful, illegal, or explicit content
- If the student's custom topic seems inappropriate, redirect to a similar but appropriate topic`;
}

export async function createTutorResponse(
  language: TargetLanguage,
  level: CEFRLevel,
  topic: SessionTopic,
  goal: SessionGoal,
  conversationHistory: Array<{ role: 'user' | 'tutor'; content: string }>,
  userMessage: string
): Promise<{
  message: string;
  messageType: string;
  corrections?: Array<{ original: string; corrected: string; explanation: string }>;
  exercise?: any;
  levelAdjustment?: string | null;
  vocabularyHighlights?: string[];
}> {
  const instructions = buildTutorInstructions(language, level, topic, goal);

  const connector = Connector.has('anthropic') ? 'anthropic' : 'openai';
  const model = Connector.has('anthropic') ? 'claude-sonnet-4-5-20250929' : 'gpt-4o';

  const agent = Agent.create({
    connector,
    model,
    instructions,
    temperature: 0.7,
  });

  // Build conversation input
  const historyText = conversationHistory
    .slice(-20) // Keep last 20 turns for context
    .map((t) => `${t.role === 'user' ? 'Student' : 'Tutor'}: ${t.content}`)
    .join('\n');

  const prompt = historyText
    ? `Previous conversation:\n${historyText}\n\nStudent's new message: ${userMessage}`
    : `Student's first message: ${userMessage}`;

  const response = await agent.run(prompt);
  const text = response.output_text || '';

  // Try to parse JSON response
  try {
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
  } catch {
    // Fall back to plain text response
  }

  return {
    message: text,
    messageType: 'text',
  };
}

// ============================================================
// Interview Agent - placement assessment
// ============================================================

export async function conductInterview(
  language: TargetLanguage,
  questionIndex: number,
  previousAnswers: Array<{ question: string; answer: string }>
): Promise<{
  nextQuestion?: string;
  isComplete: boolean;
  inferredLevel?: CEFRLevel;
  confidence?: number;
  assessment?: string;
  questionScore?: number;
}> {
  const langName = LANGUAGE_NAMES[language];
  const connector = Connector.has('anthropic') ? 'anthropic' : 'openai';
  const model = Connector.has('anthropic') ? 'claude-sonnet-4-5-20250929' : 'gpt-4o';

  const instructions = `You are a ${langName} language level assessment interviewer. Your job is to determine a student's CEFR level (A1-C2) through a series of 5-7 questions.

INTERVIEW RULES:
1. Start with a simple A1-level question and progressively increase difficulty
2. Adjust difficulty based on answers
3. Ask questions in ${langName} (with English translation for early questions)
4. Test: vocabulary, grammar, reading comprehension, and expression
5. After enough data (5-7 questions), determine the level

RESPONSE FORMAT (JSON):
{
  "nextQuestion": "The next question to ask (or null if done)",
  "isComplete": false,
  "inferredLevel": null,
  "confidence": 0,
  "assessment": "Brief assessment of the last answer",
  "questionScore": 0-10
}

When complete:
{
  "nextQuestion": null,
  "isComplete": true,
  "inferredLevel": "B1",
  "confidence": 0.85,
  "assessment": "Overall assessment summary",
  "questionScore": 0
}`;

  const agent = Agent.create({
    connector,
    model,
    instructions,
    temperature: 0.5,
  });

  const historyText = previousAnswers
    .map((qa, i) => `Q${i + 1}: ${qa.question}\nStudent: ${qa.answer}`)
    .join('\n\n');

  const prompt = questionIndex === 0
    ? `Begin the ${langName} level assessment. Ask the first question.`
    : `Assessment so far:\n${historyText}\n\nThis is question ${questionIndex + 1}. ${questionIndex >= 5 ? 'You may conclude if you have enough data.' : 'Continue the assessment.'}`;

  const response = await agent.run(prompt);
  const text = response.output_text || '';

  try {
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
  } catch {
    // fallback
  }

  return {
    nextQuestion: text,
    isComplete: false,
  };
}

// ============================================================
// Scorecard Generation
// ============================================================

export async function generateScorecard(
  language: TargetLanguage,
  level: CEFRLevel,
  turns: Array<{ role: string; content: string; messageType: string; corrections?: any[] }>,
  goal: SessionGoal
): Promise<any> {
  const langName = LANGUAGE_NAMES[language];
  const connector = Connector.has('anthropic') ? 'anthropic' : 'openai';
  const model = Connector.has('anthropic') ? 'claude-sonnet-4-5-20250929' : 'gpt-4o-mini';

  const agent = Agent.create({
    connector,
    model,
    instructions: `Analyze this ${langName} tutoring session and generate a scorecard. Respond with JSON only.`,
    temperature: 0.3,
  });

  const sessionText = turns
    .map((t) => `[${t.role}/${t.messageType}]: ${t.content}`)
    .join('\n');

  const prompt = `Generate a scorecard for this ${langName} tutoring session.
Level: ${level}
Goal: ${goal.description}

Session transcript:
${sessionText}

Respond with this exact JSON format:
{
  "accuracyScore": 0-100,
  "fluencyScore": 0-100,
  "newWordsLearned": ["word1", "word2"],
  "grammarPointsCovered": ["point1", "point2"],
  "correctionsCount": 0,
  "exercisesCompleted": 0,
  "exercisesCorrect": 0,
  "levelRecommendation": "${level}",
  "summary": "Brief summary of the session",
  "nextSteps": ["suggestion1", "suggestion2"]
}`;

  const response = await agent.run(prompt);
  const text = response.output_text || '';

  try {
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
  } catch {
    // fallback
  }

  return {
    accuracyScore: 70,
    fluencyScore: 65,
    newWordsLearned: [],
    grammarPointsCovered: [],
    correctionsCount: 0,
    exercisesCompleted: 0,
    exercisesCorrect: 0,
    summary: 'Session completed.',
    nextSteps: ['Continue practicing!'],
  };
}

// ============================================================
// TTS - Text to Speech
// ============================================================

export async function synthesizeSpeech(
  text: string,
  _language: TargetLanguage
): Promise<{ audio: Buffer; format: string }> {
  const tts = TextToSpeech.create({
    connector: 'openai',
    voice: 'nova',
  });

  const result = await tts.synthesize(text);
  return {
    audio: result.audio,
    format: result.format || 'mp3',
  };
}

// ============================================================
// STT - Speech to Text
// ============================================================

export async function transcribeAudio(
  audioBuffer: Buffer,
  language: TargetLanguage
): Promise<{ text: string; confidence?: number }> {
  const languageMap: Record<TargetLanguage, string> = {
    de: 'de',
    fr: 'fr',
    es: 'es',
  };

  const stt = SpeechToText.create({
    connector: 'openai',
    language: languageMap[language],
  });

  const result = await stt.transcribe(audioBuffer);
  return {
    text: result.text,
    confidence: undefined, // Whisper doesn't return confidence per-transcription
  };
}
