# Project Memory

## Critical: AI/LLM Integration Rule
**ALL LLM, agentic, and GenAI functionality MUST use the `@everworker/oneringai` library.** This is non-negotiable.
- Source code: `~/dev/oneringai`
- npm package: `@everworker/oneringai`
- NEVER reinvent what oneringai already provides. Import types, interfaces, enums, and utilities from it directly.
- NO duplicating types/interfaces that exist in oneringai (e.g., `Vendor`, `Agent`, `Connector`, `LLMResponse`, `InputItem`, `Message`, `MessageRole`, `ContentType`, `ToolFunction`, etc.)
- Use oneringai's `Connector` for auth, `Agent` for LLM calls, `TextToSpeech`/`SpeechToText` for audio, `ImageGeneration` for images, `SearchProvider` for web search.
- oneringai supports: OpenAI, Anthropic, Google, Groq, Together, Grok, DeepSeek, Mistral, Perplexity, Ollama, and custom vendors.
- See `~/dev/oneringai/USER_GUIDE.md` and `~/dev/oneringai/API_REFERENCE.md` for full docs.

## Active Project: LinguaAI (~/dev/tutor)
- **Stack:** Meteor 3.4 + rspack + TypeScript + React + react-bootstrap (Bootswatch Flatly theme)
- **Run:** `./run` (launches on port 3100 with settings.json)
- **Settings:** `settings.json` (gitignored) holds API keys under `private.openai.apiKey` and `private.anthropic.apiKey`
- **AI Service:** `imports/api/ai-service.ts` wraps oneringai for tutor chat, interviews, scorecards, TTS, STT
- **No Blaze/jQuery** - removed `accounts-ui`; all auth is custom React components
- **Languages:** German, French, Spanish; UI in English
