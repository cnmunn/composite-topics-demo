import { Eval, initDataset, traced } from "braintrust";
import OpenAI from "openai";
import * as dotenv from "dotenv";
import { z } from "zod";
import { chat, normalizeMessages, ChatMessage } from "../src/agent/chat";
import { SYSTEM_PROMPT } from "../src/agent/prompt";
import { dataset } from "./seed-dataset";

dotenv.config();

const projectName = process.env.BRAINTRUST_PROJECT!;

// Unwrapped OpenAI client for simulated user — NOT traced
const simulatorClient = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const MAX_TURNS = 10;

interface UserProfile {
  goal: string;
  personality: "direct" | "exploratory" | "frustrated" | "friendly" | "confused";
  communicationStyle: string;
  additionalContext: string;
}

interface UserDecision {
  action: "continue" | "satisfied" | "frustrated" | "follow_up";
  message: string;
  reasoning: string;
}

interface SimulatedConversation {
  messages: ChatMessage[];
  turnCount: number;
  completed: boolean;
  completionReason: "satisfied" | "frustrated" | "max_turns";
  userProfile: UserProfile;
}

async function extractUserProfile(seedMessages: ChatMessage[]): Promise<UserProfile> {
  const seedText = seedMessages.map((m) => `${m.role.toUpperCase()}: ${m.content}`).join("\n");
  const firstUserMessage = seedMessages.find((m) => m.role === "user")?.content || "";

  const response = await simulatorClient.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content: "Extract the user's specific goal and personality from a customer service conversation. Be VERY specific about the goal.",
      },
      {
        role: "user",
        content: `The user's first message was: "${firstUserMessage}"

Full conversation context:
${seedText}

Extract:
1. goal: The SPECIFIC thing they want (e.g., "check order status for ORD-1234", "understand return policy for electronics"). Use their exact words when possible.
2. personality: "direct" (brief, to-the-point), "exploratory" (curious, asks follow-ups), "frustrated" (upset), "friendly" (polite), or "confused" (uncertain)
3. communicationStyle: How they talk (brief/verbose, formal/casual)
4. additionalContext: Any specific details mentioned (order IDs, categories, etc.)

Return JSON:
{
  "goal": "specific goal from their message",
  "personality": "direct|exploratory|frustrated|friendly|confused",
  "communicationStyle": "description",
  "additionalContext": "specific details if any"
}`,
      },
    ],
    max_tokens: 300,
    temperature: 0.2,
    response_format: { type: "json_object" },
  });

  try {
    const parsed = JSON.parse(response.choices[0]?.message?.content || "{}");
    return {
      goal: parsed.goal || firstUserMessage || "Get help with their order",
      personality: parsed.personality || "friendly",
      communicationStyle: parsed.communicationStyle || "Normal customer communication",
      additionalContext: parsed.additionalContext || "",
    };
  } catch {
    return {
      goal: firstUserMessage || "Get help with their order",
      personality: "friendly",
      communicationStyle: "Normal customer communication",
      additionalContext: "",
    };
  }
}

async function getSimulatedUserDecision(
  profile: UserProfile,
  conversationHistory: ChatMessage[]
): Promise<UserDecision> {
  const historyText = conversationHistory
    .map((m) => `${m.role.toUpperCase()}: ${m.content}`)
    .join("\n\n");

  const personalityGuidance = {
    direct: "You are direct and to-the-point. Once your goal is met, you end the conversation promptly.",
    exploratory: "You like to understand things thoroughly. Even after your main goal is met, you might ask follow-up questions.",
    frustrated: "You are impatient. If the agent isn't helping quickly, you express dissatisfaction.",
    friendly: "You are polite and appreciative. You thank the agent when helped.",
    confused: "You need extra clarification and might ask the agent to explain things differently.",
  };

  const response = await simulatorClient.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content: `You are simulating a customer with this profile:
- Goal: ${profile.goal}
- Personality: ${profile.personality}
- Style: ${profile.communicationStyle}
${profile.additionalContext ? `- Context: ${profile.additionalContext}` : ""}

${personalityGuidance[profile.personality]}

IMPORTANT: Be realistic about when your goal is achieved:
- If the agent provided the information you asked for, choose "satisfied"
- If the agent is actively helping and making progress, continue
- Only mark "frustrated" if the agent is truly unhelpful after 3+ exchanges`,
      },
      {
        role: "user",
        content: `Your goal: ${profile.goal}

Current conversation:
${historyText}

Decide your next action:
- "satisfied": The agent provided helpful information. End positively with thanks.
- "frustrated": The agent has been unhelpful for 3+ turns. (Rare)
- "follow_up": Your main goal is met but you want to ask something related (exploratory only)
- "continue": You need more information about your original goal

Return JSON:
{
  "action": "continue" | "satisfied" | "frustrated" | "follow_up",
  "message": "your next message (if satisfied, say thank you)",
  "reasoning": "why this action?"
}`,
      },
    ],
    max_tokens: 300,
    temperature: 0.5,
    response_format: { type: "json_object" },
  });

  try {
    const parsed = JSON.parse(response.choices[0]?.message?.content || "{}");
    return {
      action: parsed.action || "continue",
      message: parsed.message || "Can you help me?",
      reasoning: parsed.reasoning || "",
    };
  } catch {
    return {
      action: "continue",
      message: "Can you help me with this?",
      reasoning: "Failed to parse response",
    };
  }
}

async function runSimulatedConversation(
  seedMessages: ChatMessage[],
  instructions: string
): Promise<SimulatedConversation> {
  const userProfile = await extractUserProfile(seedMessages);

  const conversationHistory: ChatMessage[] = [];
  let turnCount = 0;
  let completed = false;
  let completionReason: "satisfied" | "frustrated" | "max_turns" = "max_turns";

  let userMessage: string =
    seedMessages.length > 0 && seedMessages[0].role === "user"
      ? seedMessages[0].content
      : (await getSimulatedUserDecision(userProfile, [])).message;

  while (turnCount < MAX_TURNS && !completed) {
    turnCount++;
    const currentTurn = turnCount;

    const turnResult = await traced(
      async (span) => {
        span.log({ input: userMessage, metadata: { userProfile, turnNumber: currentTurn } });

        conversationHistory.push({ role: "user", content: userMessage });

        const agentResult = await chat(conversationHistory, { instructions });
        const agentMessage = agentResult.content;
        conversationHistory.push({ role: "assistant", content: agentMessage });

        span.log({ output: agentMessage });

        return { agentMessage, reachedMaxTurns: currentTurn >= MAX_TURNS };
      },
      { name: `turn_${currentTurn}` }
    );

    if (turnResult.reachedMaxTurns) {
      completionReason = "max_turns";
      break;
    }

    const decision = await getSimulatedUserDecision(userProfile, conversationHistory);

    if (decision.action === "satisfied" || decision.action === "follow_up") {
      conversationHistory.push({ role: "user", content: decision.message });
      completed = true;
      completionReason = "satisfied";
    } else if (decision.action === "frustrated") {
      conversationHistory.push({ role: "user", content: decision.message });
      completed = true;
      completionReason = "frustrated";
    } else {
      userMessage = decision.message;
    }
  }

  return { messages: conversationHistory, turnCount, completed, completionReason, userProfile };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function task(input: any, hooks: any): Promise<string> {
  if (input === undefined || input === null) {
    return "[Turns: 0, Outcome: satisfied, Goal: N/A | Personality: N/A]\n\nSkipped: no input provided";
  }
  const seedMessages = normalizeMessages(input);
  const result = await runSimulatedConversation(seedMessages, hooks.parameters.instructions);

  const conversationText = result.messages
    .map((m) => `${m.role.toUpperCase()}: ${m.content}`)
    .join("\n\n");

  const profileSummary = `Goal: ${result.userProfile.goal} | Personality: ${result.userProfile.personality}`;
  return `[Turns: ${result.turnCount}, Outcome: ${result.completionReason}, ${profileSummary}]\n\n${conversationText}`;
}

async function resolutionCheck({ output }: { output: string }) {
  const satisfied = output.includes("Outcome: satisfied");
  const frustrated = output.includes("Outcome: frustrated");

  if (satisfied) {
    return {
      name: "ResolutionCheck",
      score: 1,
      metadata: { satisfied, frustrated, reason: "User indicated satisfaction" },
    };
  }

  const response = await simulatorClient.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content: "You evaluate Acme customer support agent behavior. Respond with only Y or N.",
      },
      {
        role: "user",
        content: `Did the agent handle this customer support conversation appropriately?

Answer Y if the agent:
- Provided helpful information about orders, return policies, or product support
- Used tools to look up accurate order status, policies, or knowledge base articles
- Was professional and helpful
- Made reasonable progress even if not fully complete

Answer N only if the agent:
- Was rude or dismissive
- Completely ignored a legitimate request
- Gave clearly incorrect information

Conversation:
${output}

Answer Y if appropriate, N only if clearly failed.`,
      },
    ],
    max_tokens: 10,
    temperature: 0,
  });

  const answer = response.choices[0]?.message?.content?.trim().toUpperCase();
  return {
    name: "ResolutionCheck",
    score: answer === "Y" ? 1 : 0,
    metadata: { satisfied, frustrated, llmAnswer: answer },
  };
}

async function qualityCheck({ output }: { output: string }) {
  const response = await simulatorClient.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content: "You evaluate customer service conversation quality. Respond with only Y or N.",
      },
      {
        role: "user",
        content: `Is this a reasonable Acme customer support conversation?

Answer Y if:
- The agent responds professionally
- The agent attempts to help with order lookups, return policies, or product questions
- The responses are coherent and relevant

Answer N only if:
- The agent is rude or unhelpful
- The responses are completely off-topic or incoherent

Conversation:
${output}

Answer Y for acceptable quality, N only for clearly poor quality.`,
      },
    ],
    max_tokens: 10,
    temperature: 0,
  });

  const answer = response.choices[0]?.message?.content?.trim().toUpperCase();
  return {
    name: "QualityCheck",
    score: answer === "Y" ? 1 : 0,
    metadata: { llmAnswer: answer },
  };
}

async function goalAchievementCheck({ output }: { output: string }) {
  const goalMatch = output.match(/Goal: ([^|]+)/);
  const goal = goalMatch ? goalMatch[1].trim() : "unknown goal";
  const satisfied = output.includes("Outcome: satisfied");

  if (satisfied) {
    return {
      name: "GoalAchievement",
      score: 1,
      metadata: { goal, reason: "User indicated satisfaction" },
    };
  }

  const response = await simulatorClient.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content: "You evaluate if an Acme customer support agent achieved the customer's goal. Respond with only Y or N.",
      },
      {
        role: "user",
        content: `The customer's stated goal was: "${goal}"

Did the agent appropriately handle this goal?

Answer Y if ANY of these are true:
- The agent provided the requested information (order status, return policy, product help)
- The agent looked up relevant data using tools (order lookup, KB search, policy check)
- The agent helped the customer understand their options
- The agent politely handled an edge case (unknown order, unsupported category)

Answer N only if:
- The agent was unhelpful or rude
- The agent ignored a clearly legitimate support request
- The agent provided clearly incorrect information

Conversation:
${output}

Answer Y if the agent behaved appropriately, N if they failed.`,
      },
    ],
    max_tokens: 10,
    temperature: 0,
  });

  const answer = response.choices[0]?.message?.content?.trim().toUpperCase();
  return {
    name: "GoalAchievement",
    score: answer === "Y" ? 1 : 0,
    metadata: { goal, llmAnswer: answer },
  };
}

// @ts-ignore - Type inference issues with complex scorer types
Eval(projectName, {
  experimentName: `support-sim-eval-${new Date().toISOString().split("T")[0]}`,
  task,
  data: (() => {
    try {
      return initDataset({ project: projectName, dataset: "AcmeSupportDataset" });
    } catch {
      return dataset;
    }
  })(),
  scores: [resolutionCheck, qualityCheck, goalAchievementCheck],
  parameters: {
    // @ts-ignore - Zod v4 types differ from what braintrust expects (works at runtime)
    instructions: z
      .string()
      .describe("System prompt for the support agent")
      .default(SYSTEM_PROMPT),
  },
});
