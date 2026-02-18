# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Critical: AI/LLM Integration Rule
**ALL LLM, agentic, and GenAI functionality MUST use the `@everworker/oneringai` library.** This is non-negotiable.
- Source code: `~/dev/oneringai`
- npm package: `@everworker/oneringai`
- NEVER reinvent what oneringai already provides. Import types, interfaces, enums, and utilities from it directly.
- NO duplicating types/interfaces that exist in oneringai (e.g., `Vendor`, `Agent`, `Connector`, `LLMResponse`, `InputItem`, `Message`, `MessageRole`, `ContentType`, `ToolFunction`, etc.)
- Use oneringai's `Connector` for auth, `Agent` for LLM calls, `TextToSpeech`/`SpeechToText` for audio, `ImageGeneration` for images, `SearchProvider` for web search.
- oneringai supports: OpenAI, Anthropic, Google, Groq, Together, Grok, DeepSeek, Mistral, Perplexity, Ollama, and custom vendors.
- See `~/dev/oneringai/USER_GUIDE.md` and `~/dev/oneringai/API_REFERENCE.md` for full docs.

## Commands
- **Run dev server:** `./run` (launches on port 3100 with settings.json)
- **Run tests:** `meteor test --once --driver-package meteortesting:mocha`
- **Run full-app tests:** `TEST_WATCH=1 meteor test --full-app --driver-package meteortesting:mocha`

## Stack
Meteor 3.4 + rspack + TypeScript + React 18 + react-bootstrap (Bootswatch Flatly theme) + react-router-dom v6

## Settings
`settings.json` (gitignored) holds API keys: `private.openai.apiKey` and `private.anthropic.apiKey`. Anthropic is optional; the AI service falls back to OpenAI if Anthropic is not configured.

## Architecture

### Client/Server Split
- **Entry:** `client/main.tsx` (React root) / `server/main.ts` (AI init + imports methods/publications)
- **Shared code:** `imports/` directory, used by both client and server

### Server-Side AI (`imports/api/`)
- `ai-service.ts` — Wraps oneringai: tutor chat, level interview, scorecard generation, TTS, STT. Prefers Anthropic connector when available, falls back to OpenAI. All AI responses use JSON structured output parsed from LLM text.
- `ai-methods.ts` — Meteor methods that call ai-service (`ai.chat`, `ai.interview`, `ai.scorecard`, `ai.checkExercise`, `ai.tts`, `ai.stt`)
- `methods.ts` — CRUD Meteor methods for profiles, sessions, turns, interviews, reports
- `publications.ts` — Meteor publications: `learnerProfiles`, `sessions`, `activeSession`, `sessionTurns`
- `collections.ts` — All MongoDB collections and TypeScript interfaces/types. Five collections: `LearnerProfilesCollection`, `TutoringSessionsCollection`, `SessionTurnsCollection`, `LevelInterviewsCollection`, `UserReportsCollection`

### Client UI (`imports/ui/`)
- `App.tsx` — Router with `PrivateRoute`/`PublicRoute` guards using `Meteor.user()`
- **User flow:** Login/Register → Dashboard → Select Language → Interview (placement) → Session Setup → Tutor Chat → Scorecard
- **No Blaze/jQuery** — all auth is custom React components
- Components use react-bootstrap; styling via Bootswatch Flatly theme + `client/main.css`

### Key Domain Concepts
- **Languages:** German (`de`), French (`fr`), Spanish (`es`); UI in English
- **CEFR Levels:** A1–C2 scale for language proficiency
- **Interview:** 5–7 AI-driven questions to assess initial level
- **Session:** User picks topic + goal, then chats with AI tutor that returns structured JSON (corrections, exercises, vocabulary highlights)
- **Scorecard:** AI-generated post-session analysis with accuracy/fluency scores
