# Project Rules

## Package Manager

This project uses **pnpm**. Always use `pnpm` commands instead of `npm` or `npx`:

- Install packages: `pnpm add <package>`
- Run scripts: `pnpm run <script>` or `pnpm <script>`
- Execute binaries: `pnpm exec <command>` (instead of `npx <command>`)
- One-off commands: `pnpm dlx <package>` (instead of `npx <package>`)

Never use `npm`, `npx`, or `yarn`.

## Braintrust Project

The Braintrust project name is configured via the `BRAINTRUST_PROJECT` environment variable in `.env.local`. All code reads from `process.env.BRAINTRUST_PROJECT` — never hardcode a project name.

## Architecture

- UI: Next.js App Router with a custom `useSupportChat` hook (no Vercel AI SDK)
- Agent: Raw OpenAI client wrapped with `wrapOpenAI` from Braintrust for automatic tracing
- Tools: Wrapped with `wrapTracedTool` for per-tool span hierarchy
- Multi-turn: `conversationSpanId` passed between turns to link spans under one `conversation` span

## Span Hierarchy

```
conversation (top-level, created on first turn)
  └── chat_turn_1
        └── lookupOrder (tool span)
  └── chat_turn_2
        └── searchKnowledgeBase (tool span)
```

## Environment & Secrets

- Never log, print, or commit API keys or secrets.
- `.env.local` contains secrets and must stay in `.gitignore`.

## Running the Dev Server

```bash
pnpm dev
```

## Running Evals

```bash
pnpm exec braintrust eval evals/conversation.eval.ts --env-file .env.local
pnpm exec braintrust eval evals/sim.eval.ts --env-file .env.local
```

## Pushing Prompts

```bash
pnpm exec braintrust push prompts/support-agent.ts --env-file .env.local
```

## Generating Traces (for Topics)

```bash
pnpm generate-traces
```
