import { LLMClassifierFromSpec, LLMClassifierFromTemplate, Faithfulness } from "autoevals";

// ── Output-based scorers (from braintrust-support-demo) ──

export function toolUsage(args: {
  input: string;
  output: string;
  expected?: string;
  metadata?: { expectedTools?: string[] };
}) {
  const expectedTools = args.metadata?.expectedTools;
  if (!expectedTools || expectedTools.length === 0) {
    return { name: "ToolUsage", score: null };
  }

  const output = args.output.toLowerCase();

  // Heuristic: check if the output contains information that could only come
  // from the expected tools.
  const toolSignals: Record<string, string[]> = {
    lookupOrder: ["ord-", "tracking", "shipped", "delivered", "processing", "returned"],
    searchKnowledgeBase: ["kb-", "reset", "bluetooth", "warranty", "shipping", "troubleshoot", "battery", "blender"],
    checkReturnPolicy: ["return window", "return policy", "restocking", "refund", "business days"],
  };

  let matched = 0;
  for (const tool of expectedTools) {
    const signals = toolSignals[tool] || [];
    if (signals.some((signal) => output.includes(signal))) {
      matched++;
    }
  }

  return {
    name: "ToolUsage",
    score: matched / expectedTools.length,
  };
}

export const helpfulness = LLMClassifierFromSpec("Helpfulness", {
  prompt: `You are evaluating a customer support agent's response. Here is the data:
[BEGIN DATA]
************
[Customer question]: {{{input}}}
************
[Agent response]: {{{output}}}
************
[Ideal response]: {{{expected}}}
************
[END DATA]

Evaluate whether the agent's response is helpful and complete for the customer. Consider:
1. Does the response address the customer's question directly?
2. Is the information accurate and specific (not vague)?
3. Is the tone appropriate for customer support (friendly, professional)?
4. Does the response include all key information from the ideal response?

Select one of the following options:
(A) The response is excellent — it fully addresses the question with accurate, specific information and a helpful tone.
(B) The response is good — it addresses the main question but may be missing minor details.
(C) The response is partial — it addresses the question but is missing important information.
(D) The response is poor — it fails to address the question, is inaccurate, or is unhelpful.`,
  choice_scores: {
    A: 1.0,
    B: 0.75,
    C: 0.4,
    D: 0.0,
  },
});

// ── Trace-based scorers (from l8r) ──

/** Check if the expected tools were called (requires trace spans) */
export async function toolCallCheck({ expected, metadata, trace }: {
  expected?: unknown;
  metadata?: { expected_tools?: string[] };
  trace?: { getSpans: (opts: { spanType: string[] }) => Promise<Array<{ span_attributes?: { name?: string }; metadata?: { name?: string } }>> };
}) {
  if (!trace) return null;
  const expectedTools: string[] =
    (metadata as { expected_tools?: string[] })?.expected_tools ||
    (expected as { tools?: string[] })?.tools ||
    [];
  if (expectedTools.length === 0) return null;

  const toolSpans = await trace.getSpans({ spanType: ["tool"] });
  const actualToolSet = new Set<string>(
    toolSpans.map((span) => span.span_attributes?.name || span.metadata?.name || "")
  );

  const expectedToolSet = new Set<string>(expectedTools);
  const expectedArray = Array.from(expectedToolSet);
  const actualArray = Array.from(actualToolSet);
  const overlap = expectedArray.filter((tool) => actualToolSet.has(tool)).length;

  return {
    score: overlap / expectedToolSet.size,
    name: "toolCallCheck",
    metadata: {
      expectedTools: expectedArray,
      actualTools: actualArray,
      overlap,
      totalExpected: expectedToolSet.size,
      totalActual: actualToolSet.size,
      missingTools: expectedArray.filter((tool) => !actualToolSet.has(tool)),
      unexpectedTools: actualArray.filter((tool) => !expectedToolSet.has(tool)),
    },
  };
}

/** Check if response is grounded in tool results */
export async function faithfulnessCheck({ output, input, trace }: {
  output: string;
  input: unknown;
  trace?: { getSpans: (opts: { spanType: string[] }) => Promise<Array<{ span_attributes?: { name?: string }; metadata?: { name?: string }; output?: unknown }>> };
}) {
  if (!trace) return null;
  const toolSpans = await trace.getSpans({ spanType: ["tool"] });
  const contextParts: string[] = [];

  for (const span of toolSpans) {
    const toolName = span.span_attributes?.name || span.metadata?.name || "Tool";
    if (span.output) {
      contextParts.push(`Tool: ${toolName}\nResult: ${JSON.stringify(span.output, null, 2)}`);
    }
  }

  if (contextParts.length === 0) return null;

  return Faithfulness({
    input: typeof input === "string" ? input : JSON.stringify(input),
    output,
    context: contextParts.join("\n\n"),
  });
}

/** Check response structure and formatting */
export const structureCheck = LLMClassifierFromTemplate({
  name: "StructureCheck",
  promptTemplate: `Does the response adhere to good customer service formatting? (Y/N)

A good customer service response should:
- Be clear and easy to read
- Use formatting like **bold** for important information (amounts, dates, status)
- Organize information logically
- Include relevant details from tool results
- Be professional and helpful in tone

Response to evaluate:
{{output}}`,
  choiceScores: { Y: 1, N: 0 },
  useCoT: true,
  model: "gpt-4o-mini",
});

/** Check helpfulness of the response */
export const helpfulnessCheck = LLMClassifierFromTemplate({
  name: "HelpfulnessCheck",
  promptTemplate: `Rate whether this customer service response is helpful. (Y/N)

A helpful response should:
- Directly address the customer's question or concern
- Provide actionable information or next steps
- Be accurate based on the data retrieved
- Show empathy when appropriate
- Not leave the customer with unanswered questions

Customer query: {{input}}
Response: {{output}}`,
  choiceScores: { Y: 1, N: 0 },
  useCoT: true,
  model: "gpt-4o-mini",
});

/** Check resolution — did the agent complete the task? */
export const resolutionCheck = LLMClassifierFromTemplate({
  name: "ResolutionCheck",
  promptTemplate: `Did the agent successfully resolve or address the customer's request? (Y/N)

Consider:
- Was the customer's core need met?
- Did the agent use appropriate tools to look up accurate information?
- Is there a clear resolution or next step?

Customer query: {{input}}
Response: {{output}}`,
  choiceScores: { Y: 1, N: 0 },
  useCoT: true,
  model: "gpt-4o-mini",
});
