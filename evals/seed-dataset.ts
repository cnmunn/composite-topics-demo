export interface TestCase {
  input: string;
  expected: string;
  metadata?: {
    category: string;
    expectedTools?: string[];
  };
}

export const dataset: TestCase[] = [
  {
    input: "Where is my order #ORD-1234?",
    expected:
      "Order ORD-1234 is shipped with tracking number 1Z999AA10123456784. It contains an Acme UltraSound Speaker 3000 and the estimated delivery is January 17, 2025.",
    metadata: {
      category: "order_lookup",
      expectedTools: ["lookupOrder"],
    },
  },
  {
    input: "Has order ORD-5678 been delivered?",
    expected:
      "Yes, order ORD-5678 (Acme ErgoFit Office Chair) has been delivered.",
    metadata: {
      category: "order_lookup",
      expectedTools: ["lookupOrder"],
    },
  },
  {
    input: "What's the status of order ORD-0000?",
    expected:
      "No order was found with ID ORD-0000. Please double-check the order ID and try again.",
    metadata: {
      category: "order_lookup_edge",
      expectedTools: ["lookupOrder"],
    },
  },
  {
    input: "Can I return my headphones?",
    expected:
      "Electronics (including headphones) can be returned within 30 days. The item must be in original packaging with all accessories. Opened items are subject to a 15% restocking fee. Refunds go to the original payment method within 5-7 business days.",
    metadata: {
      category: "return_policy",
      expectedTools: ["checkReturnPolicy"],
    },
  },
  {
    input: "What is the return policy for shoes?",
    expected:
      "Footwear can be returned within 45 days. Items must be unworn with original tags attached. Worn shoes can only be exchanged for the same item in a different size. Refunds are issued to the original payment method or as store credit within 5-7 business days.",
    metadata: {
      category: "return_policy",
      expectedTools: ["checkReturnPolicy"],
    },
  },
  {
    input: "How do I reset my speaker?",
    expected:
      "To reset your UltraSound Speaker: press and hold the power button for 10 seconds until the LED flashes red, release the button and wait 30 seconds, then press the power button once to turn it back on. The speaker will enter pairing mode automatically.",
    metadata: {
      category: "knowledge_base",
      expectedTools: ["searchKnowledgeBase"],
    },
  },
  {
    input: "How do I connect my Acme device to Bluetooth?",
    expected:
      "Enable Bluetooth on your phone or computer, put your Acme device in pairing mode by holding the Bluetooth button for 3 seconds, select the device from available devices, and confirm the pairing code if prompted.",
    metadata: {
      category: "knowledge_base",
      expectedTools: ["searchKnowledgeBase"],
    },
  },
  {
    input: "My blender won't start, what should I do?",
    expected:
      "Ensure the jar is properly seated and locked, check that the lid is securely in place (safety interlock), verify the power cord is firmly plugged in, and try a different outlet. If the blender makes a grinding noise, the blade assembly may need replacement.",
    metadata: {
      category: "knowledge_base",
      expectedTools: ["searchKnowledgeBase"],
    },
  },
  {
    input: "How long does shipping take?",
    expected:
      "Standard shipping takes 5-7 business days. Express shipping (2-3 business days) is available for $9.99. Free shipping on orders over $50. All orders include tracking numbers sent via email.",
    metadata: {
      category: "knowledge_base",
      expectedTools: ["searchKnowledgeBase"],
    },
  },
  {
    input:
      "I want to return my hiking boots from order ORD-3456. What are my options?",
    expected:
      "Order ORD-3456 contains Acme TrailRunner Hiking Boots and has already been returned. Footwear can be returned within 45 days, items must be unworn with original tags attached.",
    metadata: {
      category: "multi_tool",
      expectedTools: ["lookupOrder", "checkReturnPolicy"],
    },
  },
];
