import { Eval, initDataset } from "braintrust";
import { z } from "zod";
import * as dotenv from "dotenv";
import { chat, normalizeMessages } from "../src/agent/chat";
import { SYSTEM_PROMPT } from "../src/agent/prompt";
import { dataset } from "./seed-dataset";
import {
  toolCallCheck,
  structureCheck,
  helpfulnessCheck,
  faithfulnessCheck,
  resolutionCheck,
  toolUsage,
  helpfulness,
} from "./scorers";

dotenv.config();

const projectName = process.env.BRAINTRUST_PROJECT!;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function task(input: any, hooks: any) {
  if (input === undefined || input === null) {
    return "No input provided";
  }
  const messages = normalizeMessages(input);
  const result = await chat(messages, { instructions: hooks.parameters.instructions });
  return result.content;
}

// @ts-ignore - Type inference too deep with Zod parameters (works at runtime)
Eval(projectName, {
  experimentName: `support-eval-${new Date().toISOString().split("T")[0]}`,
  task,
  data: (() => {
    try {
      return initDataset({ project: projectName, dataset: "AcmeSupportDataset" });
    } catch {
      return dataset;
    }
  })(),
  scores: [toolCallCheck, structureCheck, helpfulnessCheck, faithfulnessCheck, resolutionCheck, toolUsage, helpfulness],
  parameters: {
    // @ts-ignore - Zod v4 types differ from what braintrust expects (works at runtime)
    instructions: z
      .string()
      .describe("System prompt for the support agent")
      .default(SYSTEM_PROMPT),
  },
});
