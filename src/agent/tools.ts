import type { ChatCompletionTool } from 'openai/resources/chat/completions'
import { orders, knowledgeBase, returnPolicies } from './data'
import { currentUser } from './user'

export type ToolName = 'listOrders' | 'lookupOrder' | 'searchKnowledgeBase' | 'checkReturnPolicy'

export const supportToolDefs: ChatCompletionTool[] = [
  {
    type: 'function',
    function: {
      name: 'listOrders',
      description:
        "List all orders on file for the current customer. Use this when the customer asks about their orders or order history before diving into a specific order.",
      parameters: {
        type: 'object',
        properties: {},
        required: [],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'lookupOrder',
      description:
        'Look up an order by its order ID. Returns the order status, tracking number, product details, and estimated delivery date.',
      parameters: {
        type: 'object',
        properties: {
          orderId: {
            type: 'string',
            description: 'The order ID to look up, e.g. "ORD-1234"',
          },
        },
        required: ['orderId'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'searchKnowledgeBase',
      description:
        'Search the knowledge base for articles matching a query. Use this to find answers about product setup, troubleshooting, warranty, shipping, and account information.',
      parameters: {
        type: 'object',
        properties: {
          query: {
            type: 'string',
            description: "The search query — use keywords related to the customer's question",
          },
        },
        required: ['query'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'checkReturnPolicy',
      description:
        'Check the return policy for a specific product category. Returns the return window, conditions, and refund method.',
      parameters: {
        type: 'object',
        properties: {
          category: {
            type: 'string',
            description:
              'The product category — one of: "electronics", "furniture", "footwear", "appliances"',
          },
        },
        required: ['category'],
      },
    },
  },
]

// Tool logic functions (pure, no tracing — tracing added in tool-executor.ts)

export async function executeListOrdersLogic() {
  const customerOrders = currentUser.orderIds
    .map((id) => orders[id])
    .filter(Boolean)
    .map((o) => ({
      id: o.id,
      product: o.product,
      category: o.category,
      status: o.status,
      orderDate: o.orderDate,
    }))
  return { count: customerOrders.length, orders: customerOrders }
}

export async function executeLookupOrderLogic({ orderId }: { orderId: string }) {
  const order = orders[orderId.toUpperCase()]
  if (!order) {
    return {
      found: false as const,
      message: `No order found with ID "${orderId}". Please check the order ID and try again.`,
    }
  }
  return { found: true as const, ...order }
}

export async function executeSearchKnowledgeBaseLogic({ query }: { query: string }) {
  const queryTerms = query.toLowerCase().split(/\s+/)
  const scored = knowledgeBase.map((article) => {
    let score = 0
    for (const term of queryTerms) {
      if (article.keywords.some((kw) => kw.includes(term))) score += 2
      if (article.title.toLowerCase().includes(term)) score += 1
      if (article.content.toLowerCase().includes(term)) score += 1
    }
    return { article, score }
  })
  const results = scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((s) => ({
      id: s.article.id,
      title: s.article.title,
      content: s.article.content,
    }))
  if (results.length === 0) {
    return {
      found: false as const,
      message: 'No relevant articles found. The customer may need to be connected to a human agent.',
    }
  }
  return { found: true as const, results }
}

export async function executeCheckReturnPolicyLogic({ category }: { category: string }) {
  const policy = returnPolicies[category.toLowerCase()]
  if (!policy) {
    return {
      found: false as const,
      message: `No return policy found for category "${category}". Available categories: electronics, furniture, footwear, appliances.`,
    }
  }
  return { found: true as const, ...policy }
}
