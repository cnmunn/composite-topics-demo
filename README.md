# Composite Topics Demo

A demo app showcasing [Braintrust Topics](https://www.braintrust.dev/docs/guides/topics) — automatic clustering of LLM traces into meaningful topic groups.

The app is a fictional **Acme** customer support agent built with Next.js and OpenAI, fully instrumented with Braintrust tracing. A trace-generation script produces hundreds of diverse support conversations that Topics can cluster by task type, issue category, and customer sentiment.

## What's included

| Component | Description |
|---|---|
| `src/` | Next.js app with a streaming chat UI and tool-calling support agent |
| `scripts/generate-traces.ts` | Generates 500+ diverse traces across 20+ scenario clusters |
| `evals/` | Conversation and simulation-based evals with LLM scorers |
| `prompts/support-agent.ts` | Pushable Braintrust prompt definition |

## Setup

### 1. Install dependencies

```bash
pnpm install
```

### 2. Configure environment

```bash
cp .env.example .env.local
```

Edit `.env.local` and fill in:

- `OPENAI_API_KEY` — your OpenAI API key
- `BRAINTRUST_API_KEY` — your Braintrust API key
- `BRAINTRUST_PROJECT` — the name of your Braintrust project (e.g. `my-support-demo`)

### 3. Run the app

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) to interact with the support agent.

## Generating Topics data

The key demo script generates hundreds of traced conversations spanning diverse topic clusters:

```bash
pnpm generate-traces
```

This runs 500+ scenarios covering:

- **8 task clusters** — order tracking, returns, product setup, troubleshooting, warranty, shipping, account, product info
- **8 issue clusters** — order not found, unsupported category, out-of-scope, escalation, ambiguous, wrong company, irrelevant, damaged
- **6 sentiment clusters** — happy, angry, neutral, confused, anxious, mixed
- **Multi-intent queries** — complex scenarios requiring multiple tools

After the script completes, open your Braintrust project and navigate to **Topics** to see the automatically discovered clusters.

## Running evals

```bash
# Conversation eval — direct agent evaluation
pnpm exec braintrust eval evals/conversation.eval.ts --env-file .env.local

# Simulation eval — multi-turn simulated user conversations
pnpm exec braintrust eval evals/sim.eval.ts --env-file .env.local
```

## Pushing prompts

```bash
pnpm exec braintrust push prompts/support-agent.ts --env-file .env.local
```

## Architecture

The agent uses four tools (`listOrders`, `lookupOrder`, `searchKnowledgeBase`, `checkReturnPolicy`) backed by in-memory data. All LLM calls and tool invocations are automatically traced to Braintrust via `wrapOpenAI` and `wrapTracedTool`.

Traces follow a hierarchical span structure:

```
conversation
  └── chat_turn_1
        └── lookupOrder (tool)
  └── chat_turn_2
        └── searchKnowledgeBase (tool)
```
