# CreatorAI — AI Creative Studio Agent

CreatorAI is a conversational AI creative workspace built with Next.js, TypeScript, Tailwind CSS, shadcn/ui, and the **fal Agent SDK** (`@fal-ai/client@1.11.0-alpha.4`). Users describe what they want in natural language—or attach reference images—to generate, clarify, and iteratively refine images and videos inside a dark creative studio interface.

---

## Architecture Overview

CreatorAI separates browser presentation from server-side fal Agent orchestration:

- **Client Workspace (`src/components/`)**:
  - `CreatorStudio.tsx`: Top-level workspace managing multi-turn conversations (`localStorage`), SSE streaming state, reference attachments, and view switching (Studio Chat vs. Explore Templates vs. Settings).
  - `Sidebar.tsx`: Persistent desktop sidebar & mobile drawer with New Chat, Explore, Settings, Recent Creations history, and live `FAL_KEY` readiness indicator.
  - `PromptComposer.tsx`: Auto-sizing prompt input with `Auto` / `Image` / `Video` mode selector, drag-and-drop or file-picker reference image upload (`/api/upload`), and Stop/Generate controls.
  - `MessageBubble.tsx`, `ClarificationCard.tsx`, `MediaGallery.tsx`: Renders live generation progress (`operations` + `activities`), conversational prose, inline clarifying questions / approval gates (`pending_inputs`), responsive image cards with lightbox preview and one-click "Edit / Animate" reuse, HTML5 video players, and retryable error states.
- **Server Routes (`src/app/api/`)**:
  - `POST /api/agent/stream`: Calls `fal.agent.stream(...)` and relays incremental `AgentResponseView` snapshots over Server-Sent Events (`text/event-stream`).
  - `POST /api/agent/answer`: Submits user answers to clarification or approval requests via `fal.agent.responses.answer(...)` and resumes streaming via `fal.agent.responses.stream(...)`.
  - `POST /api/agent/cancel`: Cancels an active response via `fal.agent.responses.cancel(...)`.
  - `POST /api/upload`: Validates image files (PNG, JPEG, WebP, GIF up to 15 MB) and uploads them server-side via `fal.storage.upload(...)`.
  - `GET /api/download`: Trusted fal CDN download proxy setting `Content-Disposition: attachment` for reliable cross-browser downloads.
  - `GET /api/health`: Reports whether `FAL_KEY` is configured on the server without exposing the credential.

---

## Tech Stack

- **Framework**: Next.js 16 (App Router, TypeScript)
- **Styling & UI**: Tailwind CSS v4, shadcn/ui (`@base-ui/react`), Lucide Icons
- **AI Agent SDK**: `@fal-ai/client@1.11.0-alpha.4` (`createFalClient().agent` + `fal.storage`)

---

## Environment Variables

Create a `.env.local` file in the project root (see `.env.example`):

| Variable | Required | Scope | Description |
| --- | --- | --- | --- |
| `FAL_KEY` | Yes | Server only | Your fal.ai API key created with the **AGENT** permission preset from [fal.ai/dashboard/keys](https://fal.ai/dashboard/keys). |

> **Security Note:** `FAL_KEY` is read exclusively in Next.js Route Handlers (`src/lib/fal-server.ts`) and is never exposed to client bundles or `NEXT_PUBLIC_*` variables.

---

## Local Setup Instructions

1. **Prerequisites**: Node.js `>= 22.13` (Node 22+ recommended by the fal Agent SDK) and npm.
2. **Install dependencies**:
   ```bash
   npm install
   ```
   *(Note: `@fal-ai/client` is pinned to `1.11.0-alpha.4`, which provides the documented `.agent` namespace.)*
3. **Configure environment**:
   ```bash
   cp .env.example .env.local
   ```
   Open `.env.local` and set `FAL_KEY` to your fal.ai API key with the **AGENT** permission preset.
4. **Run the development server**:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).
5. **Verify typecheck, lint, and production build**:
   ```bash
   npx tsc --noEmit
   npm run lint
   npm run build
   npm run start
   ```

---

## Version 1 Scope (Implemented)

- Modern dark creative studio UI with left sidebar, welcome examples, Explore templates, and Settings dialog
- Natural-language prompt composer with `Auto`, `Image`, and `Video` mode selection
- Real-time streaming agent responses and live multi-step generation progress cards (`operations` & `activities`)
- Inline clarifying questions and approval checkpoints (`on_ambiguity: "ask"` + `pending_inputs` + `agent.responses.answer`)
- Multi-turn conversational context using fal `conversation_id`
- Reference image upload via `fal.storage.upload` (`input_image`) plus one-click "Edit / Animate" reuse of generated images
- In-chat image preview (with fullscreen lightbox), HTML5 video playback, and server-proxied file downloads
- Local conversation history persistence (`localStorage`), New Chat, Stop/Cancel, and Retry on error

## Version 2 Roadmap (Planned)

- User authentication (OAuth / email sessions)
- Cloud-based conversation history & asset library sync
- Multiple model selection per task inside the composer
- Saved creative skills & reusable brand presets
- Advanced editing controls (inpainting masks, strength sliders, seed lock)
- URL and video reference attachments
- Audio generation (music, SFX, voiceover)
- 3D asset generation & interactive viewer
- Team collaboration & shared workspaces

---

## Deployment Instructions

### Option 1: Vercel (Recommended)

1. Push the repository to GitHub/GitLab/Bitbucket.
2. Import the project in [Vercel](https://vercel.com/new).
3. In **Project Settings → Environment Variables**, add `FAL_KEY` (with the `AGENT` permission preset).
4. Deploy. Note that `/api/agent/stream` and `/api/agent/answer` export `maxDuration = 300` to accommodate long-running video generation streams.

### Option 2: Self-Hosted Node.js

```bash
npm ci
npm run build
FAL_KEY=your_fal_api_key_here npm run start
```

Ensure outbound HTTPS access to `fal.ai` and `*.fal.media` is permitted from the server runtime.
