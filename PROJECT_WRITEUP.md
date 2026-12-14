# CreatorAI — One-Page Project Write-Up

**Author:** Product Engineering Intern Assignment (GoStudio.ai)  
**Stack:** Next.js 16 (App Router), TypeScript, Tailwind CSS v4, shadcn/ui, fal Agent SDK (`@fal-ai/client@1.11.0-alpha.4`), Lucide Icons

---

## 1. Product Vision & Experience

CreatorAI is an AI-powered creative studio where users generate and iteratively refine images and videos through a natural-language conversational agent—combining the fluid dialogue of ChatGPT with the visual workspace of a creative production suite. Rather than forcing users to pick model endpoints, tune low-level parameters, or restart prompts from scratch, CreatorAI delegates model selection, prompt structuring, and multi-step orchestration to the **fal Agent SDK** while keeping the user in control through live progress visibility, clarifying questions, and instant visual feedback.

---

## 2. Key Architectural & SDK Decisions

### Pinning the Verified fal Agent SDK Alpha
Inspecting the published `@fal-ai/client` package revealed that `1.11.0-alpha.4` (referenced by the official fal Agent SDK quickstart) ships the full `src/agent/*` module (`createFalClient().agent`, `agent.stream()`, `agent.responses.answer()`, `agent.responses.cancel()`), whereas newer alpha builds omitted the `agent` namespace. Pinning `"@fal-ai/client": "1.11.0-alpha.4"` guarantees API fidelity without inventing methods.

### Server-Side Security & Non-Enumerable View Serialization
All fal calls execute strictly inside Next.js Node.js Route Handlers (`src/app/api/*`) using `FAL_KEY` from server environment variables. A critical SDK detail uncovered during implementation is that `AgentResponseView` exposes `output_text`, `artifacts`, `final_artifacts`, and `pending_inputs` via non-enumerable `Object.defineProperties` getters—meaning naive `JSON.stringify(view)` drops them. `serializeAgentView()` in `src/lib/fal-server.ts` explicitly extracts all fields, operations, activities, and artifacts into a typed `SerializedAgentSnapshot` DTO streamed over SSE.

### Real-Time Streaming, Human-in-the-Loop Clarifications & Multi-Turn Context
- **Live Streaming (`/api/agent/stream`)**: Streams snapshots from `fal.agent.stream()` over Server-Sent Events, powering live operation status pills and shimmer progress cards in `MessageBubble.tsx`.
- **Clarifying Questions (`/api/agent/answer`)**: Setting `fal: { on_ambiguity: "ask" }` lets the agent pause (`phase: "waiting_for_input"`) and emit structured `clarification` or `approval` requests. `ClarificationCard.tsx` renders clickable option chips and custom text inputs inline, submits via `agent.responses.answer()`, and resumes `agent.responses.stream(responseId)`.
- **Conversational Continuity & Image Editing**: Storing `response.fal.conversation_id` enables natural follow-up refinements ("make it sunset"). Reference images uploaded via `/api/upload` (`fal.storage.upload`)—or existing generated images clicked with **Edit / Animate**—are sent as `input_image` content blocks alongside `input_text`.
- **Reliable Downloads (`/api/download`)**: A host-allowlisted (`*.fal.media`, `*.fal.ai`) server proxy attaches `Content-Disposition: attachment` headers so image and video downloads succeed cleanly without CORS or cross-origin `<a download>` limitations.

---

## 3. Version 1 vs. Version 2 Scoping

Version 1 delivers the complete core studio loop: conversational image & video creation, live progress, interactive clarifications, image upload/reference editing, inline previews/playback, downloads, local conversation history, and retry/cancel controls. Authentication, cloud database sync, manual multi-model pickers, saved creative skills, audio/3D generation, and multi-user collaboration are intentionally scoped to Version 2 to keep Version 1 focused, cohesive, and production-ready within a 1–2 day engineering budget.
