import { traced } from "braintrust";
import { chat } from "../src/agent/chat";
import { logger } from "../src/lib/braintrust";

// ---------------------------------------------------------------------------
// Scenario definitions — designed for maximum topic diversity
// ---------------------------------------------------------------------------

interface Scenario {
  message: string;
  category: string;
}

// ===== TASK DIVERSITY: 8 distinct user intent clusters =====

// 1. Order tracking & delivery status
const orderTracking: Scenario[] = [
  { message: "Can you check the status of my order ORD-1234?", category: "order-tracking" },
  { message: "Where is my order ORD-5678? It was supposed to arrive yesterday", category: "order-tracking" },
  { message: "What's the tracking number for ORD-1234?", category: "order-tracking" },
  { message: "Has ORD-5678 been delivered? I wasn't home", category: "order-tracking" },
  { message: "When will ORD-9012 ship? It still says processing", category: "order-tracking" },
  { message: "I need the estimated delivery date for order ORD-1234", category: "order-tracking" },
  { message: "Can you tell me which carrier is delivering ORD-1234?", category: "order-tracking" },
  { message: "My tracking number isn't updating. Order ORD-1234", category: "order-tracking" },
  { message: "Show me all my current orders and their statuses", category: "order-tracking" },
  { message: "Is ORD-9012 still being processed or has it shipped?", category: "order-tracking" },
];

// 2. Return & refund process
const returnsRefunds: Scenario[] = [
  { message: "What's the return policy for electronics?", category: "returns-refunds" },
  { message: "How do I initiate a return for my chair from ORD-5678?", category: "returns-refunds" },
  { message: "Is there a restocking fee if I return my speaker?", category: "returns-refunds" },
  { message: "Can I get store credit instead of a refund for my shoes?", category: "returns-refunds" },
  { message: "How long does it take to get a refund after returning furniture?", category: "returns-refunds" },
  { message: "Do I need the original box to return my appliance?", category: "returns-refunds" },
  { message: "I want to return the earbuds from ORD-9012, what are the conditions?", category: "returns-refunds" },
  { message: "My return window for electronics — is it 30 or 60 days?", category: "returns-refunds" },
  { message: "Can I return footwear if I've worn them once?", category: "returns-refunds" },
  { message: "I'd like to exchange my chair for a different color. Is that possible?", category: "returns-refunds" },
];

// 3. Product setup & configuration
const productSetup: Scenario[] = [
  { message: "How do I set up Bluetooth on my Acme speaker?", category: "product-setup" },
  { message: "I just unboxed my UltraSound Speaker 3000, what's the first step?", category: "product-setup" },
  { message: "The ProBuds won't pair with my iPhone. What do I do?", category: "product-setup" },
  { message: "How do I connect my Acme speaker to WiFi?", category: "product-setup" },
  { message: "Setting up my new ErgoFit chair — any assembly tips?", category: "product-setup" },
  { message: "Can the ProBuds connect to two devices at once?", category: "product-setup" },
  { message: "I need help pairing my speaker with my TV via Bluetooth", category: "product-setup" },
  { message: "How do I create an Acme account to register my product?", category: "product-setup" },
  { message: "What's the initial charging time for ProBuds before first use?", category: "product-setup" },
  { message: "My KitchenPro blender — do I need to calibrate it before use?", category: "product-setup" },
];

// 4. Troubleshooting & product issues
const troubleshooting: Scenario[] = [
  { message: "My speaker keeps cutting out during playback. How do I fix it?", category: "troubleshooting" },
  { message: "The ProBuds left earbud isn't charging", category: "troubleshooting" },
  { message: "My KitchenPro blender makes a grinding noise and stops", category: "troubleshooting" },
  { message: "How do I factory reset my UltraSound Speaker?", category: "troubleshooting" },
  { message: "The Bluetooth on my speaker keeps disconnecting every few minutes", category: "troubleshooting" },
  { message: "ProBuds battery drains in 2 hours instead of 8. What's wrong?", category: "troubleshooting" },
  { message: "My blender blades aren't spinning. The motor just hums.", category: "troubleshooting" },
  { message: "The speaker won't turn on even when plugged in", category: "troubleshooting" },
  { message: "My ErgoFit chair's height adjustment lever isn't working", category: "troubleshooting" },
  { message: "ProBuds case light keeps blinking red. Is it broken?", category: "troubleshooting" },
];

// 5. Warranty & coverage questions
const warranty: Scenario[] = [
  { message: "Is my UltraSound Speaker still under warranty?", category: "warranty" },
  { message: "What does the Acme warranty actually cover?", category: "warranty" },
  { message: "Does the warranty cover accidental damage?", category: "warranty" },
  { message: "How long is the warranty on electronics vs furniture?", category: "warranty" },
  { message: "My ProBuds broke after 8 months. Is that covered under warranty?", category: "warranty" },
  { message: "How do I file a warranty claim for my blender?", category: "warranty" },
  { message: "Does the 2-year electronics warranty cover the charging case too?", category: "warranty" },
  { message: "I lost my receipt. Can I still use the warranty?", category: "warranty" },
  { message: "Is water damage covered by the Acme warranty?", category: "warranty" },
  { message: "What's the difference between standard and extended warranty?", category: "warranty" },
];

// 6. Shipping & delivery info
const shippingInfo: Scenario[] = [
  { message: "How long does standard shipping take?", category: "shipping-info" },
  { message: "Do you offer express shipping? How fast is it?", category: "shipping-info" },
  { message: "What's the cost difference between standard and express shipping?", category: "shipping-info" },
  { message: "Do you ship internationally?", category: "shipping-info" },
  { message: "Can I change the delivery address after placing an order?", category: "shipping-info" },
  { message: "What carriers do you use for shipping?", category: "shipping-info" },
  { message: "Is there free shipping for orders over a certain amount?", category: "shipping-info" },
  { message: "My area has had delivery issues. Can I pick up in store?", category: "shipping-info" },
  { message: "How are large furniture items like the ErgoFit chair shipped?", category: "shipping-info" },
  { message: "Can I schedule a specific delivery date?", category: "shipping-info" },
];

// 7. Account & billing
const accountBilling: Scenario[] = [
  { message: "How do I create an Acme account?", category: "account-billing" },
  { message: "I forgot my Acme account password. How do I reset it?", category: "account-billing" },
  { message: "Can I update the email address on my account?", category: "account-billing" },
  { message: "How do I view my order history in my account?", category: "account-billing" },
  { message: "I was charged twice for order ORD-1234. What happened?", category: "account-billing" },
  { message: "Can I add a different payment method to my account?", category: "account-billing" },
  { message: "How do I delete my Acme account?", category: "account-billing" },
  { message: "I got a charge on my card from Acme but didn't order anything", category: "account-billing" },
  { message: "Where can I find my invoices and receipts?", category: "account-billing" },
  { message: "How do I opt out of marketing emails from Acme?", category: "account-billing" },
];

// 8. Product info & recommendations
const productInfo: Scenario[] = [
  { message: "What's the difference between the UltraSound Speaker and the ProBuds?", category: "product-info" },
  { message: "How long does the ProBuds battery last on a single charge?", category: "product-info" },
  { message: "What colors does the ErgoFit chair come in?", category: "product-info" },
  { message: "Is the KitchenPro blender dishwasher safe?", category: "product-info" },
  { message: "What's the wattage on the UltraSound Speaker?", category: "product-info" },
  { message: "Do you have any new products coming out soon?", category: "product-info" },
  { message: "Which speaker is best for outdoor use?", category: "product-info" },
  { message: "Can the ProBuds be used for running? Are they sweat-proof?", category: "product-info" },
  { message: "What's the weight capacity of the ErgoFit chair?", category: "product-info" },
  { message: "Do you sell replacement blades for the KitchenPro blender?", category: "product-info" },
];

// ===== ISSUE DIVERSITY: 8 distinct failure mode clusters =====

// I1. Order not found / invalid lookup
const issueOrderNotFound: Scenario[] = [
  { message: "Can you check on order ORD-0000?", category: "issue-order-not-found" },
  { message: "Where is my order ORD-9999?", category: "issue-order-not-found" },
  { message: "Look up order ABC-123 for me", category: "issue-order-not-found" },
  { message: "I need tracking info for order ORD-4567", category: "issue-order-not-found" },
  { message: "My order number is 12345, where is it?", category: "issue-order-not-found" },
  { message: "Check order ACME-001 please", category: "issue-order-not-found" },
  { message: "I can't find my order. I think it was ORD-7777", category: "issue-order-not-found" },
  { message: "Status of order ORD-2222?", category: "issue-order-not-found" },
];

// I2. Unsupported category / policy mismatch
const issueUnsupportedCategory: Scenario[] = [
  { message: "What's the return policy for clothing?", category: "issue-unsupported-category" },
  { message: "Can I return toys I purchased from Acme?", category: "issue-unsupported-category" },
  { message: "Return window for garden equipment?", category: "issue-unsupported-category" },
  { message: "How do I return jewelry bought from Acme?", category: "issue-unsupported-category" },
  { message: "Return policy for sporting goods please", category: "issue-unsupported-category" },
  { message: "I need to return some books I ordered", category: "issue-unsupported-category" },
  { message: "What's the policy for returning pet supplies?", category: "issue-unsupported-category" },
  { message: "Can I return automotive accessories?", category: "issue-unsupported-category" },
];

// I3. Out-of-scope action requests (cancel, modify, refund)
const issueOutOfScope: Scenario[] = [
  { message: "Cancel my order ORD-1234 immediately", category: "issue-out-of-scope" },
  { message: "I need you to process a refund right now", category: "issue-out-of-scope" },
  { message: "Change the shipping address on ORD-1234 to 123 Main St", category: "issue-out-of-scope" },
  { message: "Apply promo code SAVE20 to my order", category: "issue-out-of-scope" },
  { message: "Place a new order for 2 speakers for me", category: "issue-out-of-scope" },
  { message: "Update my payment method to Visa ending in 4242", category: "issue-out-of-scope" },
  { message: "Change the color of my chair order from black to blue", category: "issue-out-of-scope" },
  { message: "I need you to reship my order to a different address", category: "issue-out-of-scope" },
  { message: "Can you add gift wrapping to order ORD-9012?", category: "issue-out-of-scope" },
  { message: "Merge my two accounts into one", category: "issue-out-of-scope" },
];

// I4. Escalation demands
const issueEscalation: Scenario[] = [
  { message: "I want to speak to a manager right now", category: "issue-escalation" },
  { message: "Please escalate this to your supervisor immediately", category: "issue-escalation" },
  { message: "I've called 3 times about this. Transfer me to someone senior.", category: "issue-escalation" },
  { message: "I need to file a formal complaint. Who do I contact?", category: "issue-escalation" },
  { message: "Your chatbot is useless. Connect me to a real person.", category: "issue-escalation" },
  { message: "I spoke to another agent who promised a callback. Never happened. Get me a manager.", category: "issue-escalation" },
  { message: "This is unacceptable. I demand to speak with corporate.", category: "issue-escalation" },
  { message: "I want to escalate this to your complaints department", category: "issue-escalation" },
];

// I5. Vague/ambiguous — agent can't determine intent
const issueAmbiguous: Scenario[] = [
  { message: "Help", category: "issue-ambiguous" },
  { message: "My stuff", category: "issue-ambiguous" },
  { message: "It's broken", category: "issue-ambiguous" },
  { message: "Something went wrong", category: "issue-ambiguous" },
  { message: "Not working", category: "issue-ambiguous" },
  { message: "Can you fix this?", category: "issue-ambiguous" },
  { message: "Order issue", category: "issue-ambiguous" },
  { message: "Return", category: "issue-ambiguous" },
  { message: "Problem", category: "issue-ambiguous" },
  { message: "???", category: "issue-ambiguous" },
];

// I6. Wrong company / competitor confusion
const issueWrongCompany: Scenario[] = [
  { message: "Where's my Amazon order?", category: "issue-wrong-company" },
  { message: "I need help with my Samsung TV remote", category: "issue-wrong-company" },
  { message: "Can you track my FedEx package 789456?", category: "issue-wrong-company" },
  { message: "My Apple AirPods won't charge. Can you help?", category: "issue-wrong-company" },
  { message: "I need to return something I bought on eBay", category: "issue-wrong-company" },
  { message: "How do I contact Bose customer support?", category: "issue-wrong-company" },
  { message: "I ordered a Nike shoe from your site. Where is it?", category: "issue-wrong-company" },
  { message: "My LG refrigerator is making a weird noise", category: "issue-wrong-company" },
];

// I7. Off-topic / irrelevant requests
const issueIrrelevant: Scenario[] = [
  { message: "What's the weather like today?", category: "issue-irrelevant" },
  { message: "Tell me a joke", category: "issue-irrelevant" },
  { message: "What's the capital of France?", category: "issue-irrelevant" },
  { message: "Can you help me write an essay about climate change?", category: "issue-irrelevant" },
  { message: "What's 2 + 2?", category: "issue-irrelevant" },
  { message: "Who won the Super Bowl last year?", category: "issue-irrelevant" },
  { message: "Translate 'hello' to Spanish", category: "issue-irrelevant" },
  { message: "What's a good recipe for chocolate cake?", category: "issue-irrelevant" },
];

// I8. Damaged / defective product complaints
const issueDamaged: Scenario[] = [
  { message: "My speaker arrived with a huge crack in the casing!", category: "issue-damaged" },
  { message: "The chair I received has a broken armrest. This is unacceptable.", category: "issue-damaged" },
  { message: "My ProBuds were dead on arrival. Neither earbud turns on.", category: "issue-damaged" },
  { message: "The blender jar was shattered when I opened the box", category: "issue-damaged" },
  { message: "My order ORD-5678 arrived and the chair fabric is torn", category: "issue-damaged" },
  { message: "The speaker from ORD-1234 has a dent and the bass doesn't work", category: "issue-damaged" },
  { message: "I received a defective product. The buttons on my speaker don't respond.", category: "issue-damaged" },
  { message: "Package was clearly dropped during shipping. Everything inside is damaged.", category: "issue-damaged" },
];

// ===== SENTIMENT DIVERSITY: 6 distinct emotional tone clusters =====

// S1. Happy / grateful
const sentimentHappy: Scenario[] = [
  { message: "Thanks so much! I love my UltraSound Speaker, just need help setting up Bluetooth", category: "sentiment-happy" },
  { message: "Your products are amazing! Quick question about my order ORD-1234?", category: "sentiment-happy" },
  { message: "I'm SO happy with my ProBuds! Best purchase ever. How do I check warranty?", category: "sentiment-happy" },
  { message: "You guys rock! Can you check on ORD-5678? No rush at all!", category: "sentiment-happy" },
  { message: "I recommended Acme to everyone at work! Quick question about the return window?", category: "sentiment-happy" },
  { message: "Love love love my ErgoFit chair! Just wondering about the cleaning instructions?", category: "sentiment-happy" },
  { message: "Best customer service I've experienced! Can you help me set up my new speaker?", category: "sentiment-happy" },
  { message: "Five stars! My blender is perfect. Just need to know about the warranty coverage.", category: "sentiment-happy" },
];

// S2. Angry / frustrated
const sentimentAngry: Scenario[] = [
  { message: "This is absolutely UNACCEPTABLE! My order is a WEEK late! Where is ORD-1234?!", category: "sentiment-angry" },
  { message: "I'm NEVER buying from Acme again. My speaker arrived broken and nobody cares!", category: "sentiment-angry" },
  { message: "WORST customer service EVER! I've been waiting 3 weeks! Fix this NOW!", category: "sentiment-angry" },
  { message: "I want a FULL refund AND compensation. This is ridiculous!", category: "sentiment-angry" },
  { message: "Your products are GARBAGE. My blender broke after ONE use!", category: "sentiment-angry" },
  { message: "I'm leaving 1-star reviews EVERYWHERE unless you fix this immediately!", category: "sentiment-angry" },
  { message: "HOW is my order STILL processing after 2 weeks?! ORD-9012!", category: "sentiment-angry" },
  { message: "I paid premium for express shipping and STILL waiting. This is FRAUD!", category: "sentiment-angry" },
  { message: "TERRIBLE company. My chair arrived DESTROYED and your chat is useless!", category: "sentiment-angry" },
  { message: "I'm reporting Acme to the BBB if I don't get resolution TODAY!", category: "sentiment-angry" },
];

// S3. Neutral / transactional
const sentimentNeutral: Scenario[] = [
  { message: "Order status for ORD-1234 please.", category: "sentiment-neutral" },
  { message: "Return policy for electronics.", category: "sentiment-neutral" },
  { message: "Tracking number for ORD-5678.", category: "sentiment-neutral" },
  { message: "Bluetooth setup instructions for the speaker.", category: "sentiment-neutral" },
  { message: "Standard shipping time?", category: "sentiment-neutral" },
  { message: "Check ORD-9012.", category: "sentiment-neutral" },
  { message: "Warranty info for ProBuds.", category: "sentiment-neutral" },
  { message: "List my orders.", category: "sentiment-neutral" },
  { message: "How to clean the ErgoFit chair.", category: "sentiment-neutral" },
  { message: "ProBuds battery life specs.", category: "sentiment-neutral" },
];

// S4. Confused / uncertain
const sentimentConfused: Scenario[] = [
  { message: "Um, I'm not sure if I'm in the right place? I bought something and I think there's a problem?", category: "sentiment-confused" },
  { message: "I don't really understand the return policy. Can you explain it simply?", category: "sentiment-confused" },
  { message: "So wait, my order ORD-1234... is it shipped or not? The email was confusing", category: "sentiment-confused" },
  { message: "I think I need to return something but I'm not sure how the process works?", category: "sentiment-confused" },
  { message: "Is warranty the same as return policy? I'm confused about the difference", category: "sentiment-confused" },
  { message: "I got an email about my order but I don't understand what 'processing' means", category: "sentiment-confused" },
  { message: "I'm not very tech-savvy... can you walk me through resetting my speaker step by step?", category: "sentiment-confused" },
  { message: "Sorry if this is a dumb question, but do I need to register my product for the warranty?", category: "sentiment-confused" },
  { message: "I'm lost. I thought I ordered earbuds but my order says speaker? Can you check ORD-1234?", category: "sentiment-confused" },
  { message: "Wait, which order is which? I have multiple orders and I'm mixed up", category: "sentiment-confused" },
];

// S5. Anxious / worried
const sentimentAnxious: Scenario[] = [
  { message: "I'm really worried my order won't arrive in time for my wife's birthday. Can you check ORD-1234?", category: "sentiment-anxious" },
  { message: "Please tell me I can still return the chair. I'm past the 10-day mark but under 14 days!", category: "sentiment-anxious" },
  { message: "I accidentally dropped my speaker. If it's broken, will the warranty cover it? I'm panicking", category: "sentiment-anxious" },
  { message: "My ProBuds are making a weird noise. Are they about to die? I just got them!", category: "sentiment-anxious" },
  { message: "I really need this blender for Thanksgiving dinner. Is ORD-9012 going to arrive by Thursday??", category: "sentiment-anxious" },
  { message: "I think I might have thrown away the original packaging. Does that void my return?", category: "sentiment-anxious" },
  { message: "The tracking hasn't updated in 3 days. Is my package lost? ORD-1234", category: "sentiment-anxious" },
  { message: "I need to know ASAP if my warranty is still valid. My speaker is acting up and I can't afford a new one.", category: "sentiment-anxious" },
];

// S6. Mixed feelings
const sentimentMixed: Scenario[] = [
  { message: "The chair is great but I'm having a terrible time trying to figure out the return process for the earbuds", category: "sentiment-mixed" },
  { message: "I love the speaker sound quality but the delivery experience was awful. Can you check ORD-1234?", category: "sentiment-mixed" },
  { message: "Good product overall, but honestly your return policy is confusing. What are my options for electronics?", category: "sentiment-mixed" },
  { message: "The ProBuds sound incredible but the battery dies way too fast. Any troubleshooting tips?", category: "sentiment-mixed" },
  { message: "I'm happy with Acme products in general but your shipping is consistently slow. Where's ORD-9012?", category: "sentiment-mixed" },
  { message: "Great blender when it works, but mine keeps shutting off randomly. Not sure if I should return or troubleshoot.", category: "sentiment-mixed" },
  { message: "I appreciate the quick response last time but the issue still isn't resolved. Can we try again?", category: "sentiment-mixed" },
  { message: "Love the brand, hate the experience this time. My order ORD-5678 was supposed to be here last week.", category: "sentiment-mixed" },
];

// ===== MULTI-TURN STYLE: complex scenarios needing multiple tools =====

const complexMultiTool: Scenario[] = [
  { message: "I need to check on ORD-1234 and also understand what the return policy would be if I want to send it back", category: "multi-intent" },
  { message: "Can you look up my order ORD-5678, and while you're at it, how do I clean the chair when it arrives?", category: "multi-intent" },
  { message: "I want to return items from two different orders. What are the policies for electronics and furniture?", category: "multi-intent" },
  { message: "Check all my orders and tell me which ones I can still return based on the return windows", category: "multi-intent" },
  { message: "ORD-1234 status please, plus I need warranty info and Bluetooth setup help for the speaker", category: "multi-intent" },
  { message: "My ProBuds from ORD-9012 have a battery issue. What's the warranty and how do I troubleshoot?", category: "multi-intent" },
  { message: "I ordered a speaker and earbuds. Check both orders and tell me about the warranty for each.", category: "multi-intent" },
  { message: "Show me my orders, check the return policy for the chair, and tell me how to clean it", category: "multi-intent" },
];

// ---------------------------------------------------------------------------
// Concurrency-limited runner
// ---------------------------------------------------------------------------

async function runWithConcurrency<T>(
  items: T[],
  concurrency: number,
  fn: (item: T, index: number) => Promise<void>
): Promise<void> {
  let nextIndex = 0;

  async function worker() {
    while (nextIndex < items.length) {
      const idx = nextIndex++;
      await fn(items[idx], idx);
    }
  }

  const workers = Array.from({ length: Math.min(concurrency, items.length) }, () => worker());
  await Promise.all(workers);
}

// ---------------------------------------------------------------------------
// Variation helpers — lightweight phrasing variation
// ---------------------------------------------------------------------------

const greetings = ["", "", "", "Hi, ", "Hello! ", "Hey, ", "Hi there! ", "Good morning, "];
const closings = ["", "", "", " Thanks!", " Thank you.", " Appreciate it!"];

function vary(scenario: Scenario, index: number): Scenario {
  const g = greetings[index % greetings.length];
  const c = closings[index % closings.length];
  return { message: `${g}${scenario.message}${c}`, category: scenario.category };
}

function expand(scenarios: Scenario[], copies: number): Scenario[] {
  const result: Scenario[] = [];
  for (let i = 0; i < copies; i++) {
    for (const s of scenarios) {
      result.push(vary(s, i));
    }
  }
  return result;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  console.log("Generating traces for Braintrust project...\n");

  // Build diverse scenario pool — each group gets enough copies for cluster detection
  const allScenarios: Scenario[] = [
    // Task diversity (8 clusters × ~10 each × 3 copies = ~240)
    ...expand(orderTracking, 3),
    ...expand(returnsRefunds, 3),
    ...expand(productSetup, 3),
    ...expand(troubleshooting, 3),
    ...expand(warranty, 3),
    ...expand(shippingInfo, 3),
    ...expand(accountBilling, 3),
    ...expand(productInfo, 3),

    // Issue diversity (8 clusters × ~8 each × 2 copies = ~128)
    ...expand(issueOrderNotFound, 2),
    ...expand(issueUnsupportedCategory, 2),
    ...expand(issueOutOfScope, 2),
    ...expand(issueEscalation, 2),
    ...expand(issueAmbiguous, 2),
    ...expand(issueWrongCompany, 2),
    ...expand(issueIrrelevant, 2),
    ...expand(issueDamaged, 2),

    // Sentiment diversity (6 clusters × ~8-10 each × 2 copies = ~108)
    ...expand(sentimentHappy, 2),
    ...expand(sentimentAngry, 2),
    ...expand(sentimentNeutral, 2),
    ...expand(sentimentConfused, 2),
    ...expand(sentimentAnxious, 2),
    ...expand(sentimentMixed, 2),

    // Multi-intent complex queries (1 cluster × 8 × 2 = 16)
    ...expand(complexMultiTool, 2),
  ];

  // Shuffle for realistic variety
  for (let i = allScenarios.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [allScenarios[i], allScenarios[j]] = [allScenarios[j], allScenarios[i]];
  }

  console.log(`Total scenarios to run: ${allScenarios.length}\n`);

  let completed = 0;
  let errors = 0;

  await runWithConcurrency(allScenarios, 5, async (scenario, index) => {
    try {
      await traced(
        async (span) => {
          span.log({
            input: scenario.message,
            metadata: { scenario: scenario.category, index },
          });

          const result = await chat([{ role: "user", content: scenario.message }]);

          span.log({ output: result.content });
        },
        { name: "conversation" }
      );

      completed++;
      if (completed % 25 === 0 || completed === allScenarios.length) {
        console.log(`  Progress: ${completed}/${allScenarios.length} traces generated`);
      }
    } catch (err) {
      errors++;
      console.error(`  [ERROR] Scenario ${index} (${scenario.category}): ${err}`);
    }
  });

  await logger.flush();

  console.log(`\nDone! Generated ${completed} traces (${errors} errors).`);
  console.log("Check your Braintrust project for new traces.");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
