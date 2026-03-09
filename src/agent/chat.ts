import { openai } from '@/lib/braintrust'
import { supportToolDefs, ToolName } from './tools'
import { executeTool } from './tool-executor'
import { SYSTEM_PROMPT } from './prompt'
import type { ChatCompletionMessageParam } from 'openai/resources/chat/completions'

// Function-only tool call shape (OpenAI v6 union includes non-function variants)
export interface FunctionToolCall {
  id: string
  type: 'function'
  function: { name: string; arguments: string }
}

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system' | 'tool'
  content: string
  tool_calls?: FunctionToolCall[]
  tool_call_id?: string
}

export interface ChatOptions {
  instructions?: string
}

export interface ChatResult {
  content: string
  messages: ChatCompletionMessageParam[]
}

/**
 * Normalize various input formats into a clean ChatMessage array.
 * Handles: arrays, strings, { messages: [] }, { input: "" }
 * Validates tool message ordering (removes orphaned tool messages).
 */
export function normalizeMessages(input: unknown): ChatMessage[] {
  if (input === undefined || input === null) {
    throw new Error('Input cannot be undefined or null')
  }

  let rawMessages: unknown[]

  if (Array.isArray(input)) {
    rawMessages = input
  } else if (typeof input === 'string') {
    return [{ role: 'user', content: input }]
  } else if (typeof input === 'object') {
    const obj = input as Record<string, unknown>
    if (obj.messages && Array.isArray(obj.messages)) {
      rawMessages = obj.messages
    } else if (obj['0'] !== undefined) {
      rawMessages = Object.values(obj)
    } else if (obj.input) {
      return Array.isArray(obj.input)
        ? normalizeMessages(obj.input)
        : [{ role: 'user', content: String(obj.input) }]
    } else if (obj.content) {
      return [{ role: (obj.role as 'user' | 'assistant') || 'user', content: String(obj.content) }]
    } else {
      return [{ role: 'user', content: JSON.stringify(input) }]
    }
  } else {
    return [{ role: 'user', content: JSON.stringify(input) }]
  }

  // Transform and validate tool message ordering
  const messages: ChatMessage[] = []
  let pendingToolCallIds = new Set<string>()

  for (const m of rawMessages) {
    const msg = m as Record<string, unknown>
    const role = msg.role as string

    if (role === 'tool') {
      if (!pendingToolCallIds.has(msg.tool_call_id as string)) continue
      pendingToolCallIds.delete(msg.tool_call_id as string)
      messages.push({
        role: 'tool',
        content: String(msg.content),
        tool_call_id: msg.tool_call_id as string,
      })
    } else if (role === 'assistant') {
      const toolCalls = msg.tool_calls as FunctionToolCall[] | undefined
      if (toolCalls?.length) {
        if (pendingToolCallIds.size > 0 && messages.length > 0) {
          const lastMsg = messages[messages.length - 1]
          if (lastMsg.role === 'assistant' && lastMsg.tool_calls) messages.pop()
        }
        pendingToolCallIds = new Set(toolCalls.map((tc) => tc.id))
        messages.push({ role: 'assistant', content: String(msg.content || ''), tool_calls: toolCalls })
      } else {
        if (pendingToolCallIds.size > 0 && messages.length > 0) {
          const lastMsg = messages[messages.length - 1]
          if (lastMsg.role === 'assistant' && lastMsg.tool_calls) messages.pop()
        }
        pendingToolCallIds = new Set()
        messages.push({ role: 'assistant', content: String(msg.content) })
      }
    } else {
      if (pendingToolCallIds.size > 0 && messages.length > 0) {
        const lastMsg = messages[messages.length - 1]
        if (lastMsg.role === 'assistant' && lastMsg.tool_calls) messages.pop()
      }
      pendingToolCallIds = new Set()
      messages.push({ role: role as 'user' | 'system', content: String(msg.content) })
    }
  }

  // Remove trailing assistant message with unanswered tool_calls
  if (messages.length > 0 && pendingToolCallIds.size > 0) {
    const lastMsg = messages[messages.length - 1]
    if (lastMsg.role === 'assistant' && lastMsg.tool_calls) messages.pop()
  }

  return messages
}

/**
 * Pure chat function — no span management.
 * LLM calls are auto-traced via wrapOpenAI.
 * Tool calls are auto-traced via wrapTracedTool.
 * Used by evals; the API route has its own streaming loop.
 */
export async function chat(messages: ChatMessage[], options: ChatOptions = {}): Promise<ChatResult> {
  const conversationMessages: ChatCompletionMessageParam[] = [
    { role: 'system', content: options.instructions || SYSTEM_PROMPT },
    ...messages.map((m) => {
      if (m.role === 'tool') {
        return { role: 'tool' as const, content: m.content, tool_call_id: m.tool_call_id! }
      }
      if (m.tool_calls) {
        return { role: 'assistant' as const, content: m.content || null, tool_calls: m.tool_calls }
      }
      return { role: m.role as 'user' | 'assistant', content: m.content }
    }),
  ]

  let assistantContent = ''
  let continueLoop = true

  while (continueLoop) {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: conversationMessages,
      tools: supportToolDefs,
      tool_choice: 'auto',
    })

    const message = response.choices[0]?.message
    assistantContent = message?.content || ''
    const toolCalls = (message?.tool_calls || []).filter(
      (tc): tc is FunctionToolCall => tc.type === 'function'
    )

    if (toolCalls.length > 0) {
      conversationMessages.push({
        role: 'assistant',
        content: assistantContent || null,
        tool_calls: toolCalls,
      })

      for (const tc of toolCalls) {
        const { result, error } = await executeTool(
          tc.function.name as ToolName,
          JSON.parse(tc.function.arguments || '{}')
        )
        conversationMessages.push({
          role: 'tool',
          content: JSON.stringify(error ? { error } : result),
          tool_call_id: tc.id,
        })
      }
    } else {
      continueLoop = false
      conversationMessages.push({ role: 'assistant', content: assistantContent })
    }
  }

  return {
    content: assistantContent,
    messages: conversationMessages.slice(1), // Exclude system prompt
  }
}
