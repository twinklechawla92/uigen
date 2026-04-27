# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run setup          # First-time setup: install deps, generate Prisma client, run migrations
npm run dev            # Dev server with Turbopack
npm run build          # Production build
npm run lint           # ESLint via Next.js
npm run test           # Vitest unit tests
npm run db:reset       # Drop and recreate the SQLite database
```

Run a single test file:
```bash
npx vitest run src/path/to/file.test.ts
```

## Architecture

UIGen is an AI-powered React component generator. Users describe components in a chat interface; Claude generates code that renders live in a preview iframe. The virtual file system (VFS) is the central data structure shared across all layers.

### Data Flow

```
User chat message
  → POST /api/chat (with current VFS serialized as Record<path, FileNode>)
  → Vercel AI SDK streamText() with Claude Haiku 4.5
  → AI invokes tools: str_replace_editor (create/edit files) or file_manager (rename/delete)
  → Tool results stream back to client
  → FileSystemContext executes tool calls, mutates in-memory VFS
  → Preview iframe re-renders with updated files
  → If authenticated + projectId: full conversation + VFS saved to SQLite
```

API route limits: `maxDuration: 120s`, `maxTokens: 10000`, `maxSteps: 40` (real), `maxSteps: 4` (mock).

### Key Files

- `src/app/api/chat/route.ts` — single AI endpoint; defines `str_replace_editor` and `file_manager` tools; uses prompt caching (ephemeral) on the system prompt
- `src/lib/file-system.ts` — in-memory VFS implementation (no disk I/O); serializable for DB storage and API transport
- `src/lib/contexts/file-system-context.tsx` — React context wrapping VFS; executes tool calls and triggers re-renders
- `src/lib/contexts/chat-context.tsx` — wraps Vercel AI SDK's `useChat`; integrates with FileSystem context; tracks anonymous sessions in sessionStorage
- `src/app/main-content.tsx` — root layout: resizable chat panel (left 35%) + preview/code tabs (right 65%)
- `src/lib/auth.ts` — JWT auth via `jose`; HTTP-only cookies; 7-day expiry
- `src/lib/provider.ts` — returns real `anthropic(MODEL)` or `MockLanguageModel` based on whether `ANTHROPIC_API_KEY` is set
- `src/lib/transform/jsx-transformer.ts` — Babel-based JSX/TSX → browser JS transform used by the preview iframe
- `src/actions/index.ts` — Server Actions: `signIn`, `signUp`, `signOut`, `getUser`; passwords hashed with bcrypt
- `prisma/schema.prisma` — SQLite schema: `User` and `Project` (`messages` + VFS `data` stored as JSON strings)

### Preview Rendering Pipeline

The preview iframe cannot execute JSX directly. `jsx-transformer.ts` handles this via `@babel/standalone`:

1. CSS imports are stripped (collected and returned separately to avoid injection)
2. Imports referencing files absent from the VFS are replaced with auto-generated placeholder modules (empty React components) so Babel doesn't error
3. Babel transpiles JSX/TSX to plain JS with the automatic React runtime
4. The transformed code is injected into the iframe

### Server Actions

`src/actions/` contains Next.js Server Actions (not API routes):
- `index.ts` — auth (`signIn`, `signUp`, `signOut`, `getUser`)
- `create-project.ts`, `get-project.ts`, `get-projects.ts` — project CRUD backed by Prisma

### Anonymous Session Flow

Unauthenticated users can still use the app. `src/lib/anon-work-tracker.ts` persists their in-progress work to `sessionStorage`. On sign-up, the anonymous VFS and messages are migrated to the newly created project before redirecting.

### Routing

Next.js 15 App Router:
- `/` — auth check; redirects to most recent project or creates a new one
- `/[projectId]` — project workspace; requires authentication
- `/api/chat` — POST, streaming SSE response

### State Management

Context API only (no Redux/Zustand):
- `ChatContext` owns messages, input, and submission state
- `FileSystemContext` owns the VFS instance and exposes CRUD + tool-execution methods
- Auth state flows through Server Components via `getSession()`; no client-side auth store

### Tests

Vitest with jsdom. Test files live alongside source as `__tests__/*.test.ts(x)`. Key coverage areas: VFS operations (`file-system`), JSX transformer, contexts, and UI components.

### Environment

`ANTHROPIC_API_KEY` in `.env` is optional. When absent, the API route uses a mock provider that returns static responses, allowing UI development without an API key.

`node-compat.cjs` (required via `NODE_OPTIONS`) strips `globalThis.localStorage` and `globalThis.sessionStorage` to prevent Node.js 25+ Web Storage API conflicts during SSR. Don't remove it.

### Path Alias

`@/*` maps to `./src/*` (configured in `tsconfig.json`).
