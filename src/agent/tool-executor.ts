import { wrapTracedTool } from '@/lib/braintrust'
import {
  ToolName,
  executeListOrdersLogic,
  executeLookupOrderLogic,
  executeSearchKnowledgeBaseLogic,
  executeCheckReturnPolicyLogic,
} from './tools'

// Wrap each tool with Braintrust tracing for per-tool span hierarchy
const executeListOrders = wrapTracedTool(async function listOrders() {
  return executeListOrdersLogic()
})

const executeLookupOrder = wrapTracedTool(async function lookupOrder(
  params: { orderId: string }
) {
  return executeLookupOrderLogic(params)
})

const executeSearchKnowledgeBase = wrapTracedTool(async function searchKnowledgeBase(
  params: { query: string }
) {
  return executeSearchKnowledgeBaseLogic(params)
})

const executeCheckReturnPolicy = wrapTracedTool(async function checkReturnPolicy(
  params: { category: string }
) {
  return executeCheckReturnPolicyLogic(params)
})

export async function executeTool(
  toolName: ToolName,
  parameters: Record<string, unknown>
): Promise<{ result: unknown; error?: string }> {
  try {
    let result: unknown

    switch (toolName) {
      case 'listOrders':
        result = await executeListOrders()
        break
      case 'lookupOrder':
        result = await executeLookupOrder(parameters as { orderId: string })
        break
      case 'searchKnowledgeBase':
        result = await executeSearchKnowledgeBase(parameters as { query: string })
        break
      case 'checkReturnPolicy':
        result = await executeCheckReturnPolicy(parameters as { category: string })
        break
      default:
        throw new Error(`Unknown tool: ${toolName}`)
    }

    return { result }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    return { result: null, error: errorMessage }
  }
}
