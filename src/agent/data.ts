export interface Order {
  id: string;
  customerName: string;
  product: string;
  category: string;
  status: "processing" | "shipped" | "delivered" | "returned";
  trackingNumber: string | null;
  orderDate: string;
  estimatedDelivery: string | null;
}

export const orders: Record<string, Order> = {
  "ORD-1234": {
    id: "ORD-1234",
    customerName: "Alex Johnson",
    product: 'Acme UltraSound Speaker 3000 - 15" Bluetooth',
    category: "electronics",
    status: "shipped",
    trackingNumber: "1Z999AA10123456784",
    orderDate: "2025-01-10",
    estimatedDelivery: "2025-01-17",
  },
  "ORD-5678": {
    id: "ORD-5678",
    customerName: "Alex Johnson",
    product: "Acme ErgoFit Office Chair - Midnight Black",
    category: "furniture",
    status: "delivered",
    trackingNumber: "1Z999AA10198765432",
    orderDate: "2025-01-03",
    estimatedDelivery: "2025-01-10",
  },
  "ORD-9012": {
    id: "ORD-9012",
    customerName: "Alex Johnson",
    product: "Acme ProBuds Wireless Earbuds",
    category: "electronics",
    status: "processing",
    trackingNumber: null,
    orderDate: "2025-01-15",
    estimatedDelivery: "2025-01-22",
  },
  "ORD-3456": {
    id: "ORD-3456",
    customerName: "Dan Lee",
    product: "Acme TrailRunner Hiking Boots - Size 11",
    category: "footwear",
    status: "returned",
    trackingNumber: "1Z999AA10111222333",
    orderDate: "2024-12-20",
    estimatedDelivery: null,
  },
  "ORD-7890": {
    id: "ORD-7890",
    customerName: "Eve Martinez",
    product: "Acme KitchenPro Blender - 1200W",
    category: "appliances",
    status: "shipped",
    trackingNumber: "1Z999AA10144455566",
    orderDate: "2025-01-12",
    estimatedDelivery: "2025-01-19",
  },
};

export interface KnowledgeBaseArticle {
  id: string;
  title: string;
  content: string;
  keywords: string[];
}

export const knowledgeBase: KnowledgeBaseArticle[] = [
  {
    id: "KB-001",
    title: "How to Reset Your Acme UltraSound Speaker",
    content:
      "To reset your UltraSound Speaker: 1) Press and hold the power button for 10 seconds until the LED flashes red. 2) Release the button and wait 30 seconds. 3) Press the power button once to turn it back on. The speaker will enter pairing mode automatically.",
    keywords: ["reset", "speaker", "ultrasound", "troubleshoot", "pairing"],
  },
  {
    id: "KB-002",
    title: "Setting Up Bluetooth on Acme Devices",
    content:
      "To pair your Acme device via Bluetooth: 1) Enable Bluetooth on your phone or computer. 2) Put your Acme device in pairing mode (usually by holding the Bluetooth button for 3 seconds). 3) Select your Acme device from the list of available devices. 4) Confirm the pairing code if prompted.",
    keywords: ["bluetooth", "pairing", "connect", "setup", "wireless"],
  },
  {
    id: "KB-003",
    title: "Acme Warranty Coverage",
    content:
      "All Acme products come with a 1-year limited warranty covering manufacturing defects. Electronics have an extended 2-year warranty. Warranty does not cover physical damage, water damage, or normal wear and tear. To file a warranty claim, contact support with your order number and a description of the issue.",
    keywords: ["warranty", "coverage", "defect", "claim", "repair"],
  },
  {
    id: "KB-004",
    title: "Shipping and Delivery Information",
    content:
      "Standard shipping takes 5-7 business days. Express shipping (2-3 business days) is available for an additional $9.99. Free shipping on orders over $50. All orders include tracking numbers sent via email once the item ships. International shipping is available to select countries.",
    keywords: [
      "shipping",
      "delivery",
      "tracking",
      "express",
      "international",
    ],
  },
  {
    id: "KB-005",
    title: "How to Clean Your Acme ErgoFit Chair",
    content:
      "To clean your ErgoFit Chair: 1) Use a damp cloth with mild soap for the mesh backrest. 2) Wipe down armrests and base with a dry microfiber cloth. 3) Vacuum the seat cushion monthly. 4) Do not use harsh chemicals or bleach. For stubborn stains, use a fabric-safe upholstery cleaner.",
    keywords: ["clean", "chair", "ergofit", "maintenance", "stain"],
  },
  {
    id: "KB-006",
    title: "Acme ProBuds - Charging and Battery Life",
    content:
      "Acme ProBuds offer up to 8 hours of playback on a single charge, with an additional 24 hours from the charging case. To charge: place earbuds in the case and connect via USB-C. A full charge takes approximately 1.5 hours. The LED on the case shows green (full), yellow (50%), or red (low).",
    keywords: [
      "probuds",
      "charging",
      "battery",
      "earbuds",
      "usb-c",
      "case",
    ],
  },
  {
    id: "KB-007",
    title: "Creating an Acme Account",
    content:
      "To create an Acme account: 1) Visit acme.example.com/signup. 2) Enter your email and create a password. 3) Verify your email address. Benefits include order tracking, faster checkout, exclusive deals, and access to your order history. You can also sign up with Google or Apple ID.",
    keywords: ["account", "signup", "register", "login", "profile"],
  },
  {
    id: "KB-008",
    title: "Troubleshooting Acme KitchenPro Blender",
    content:
      "If your KitchenPro Blender won't start: 1) Ensure the jar is properly seated and locked. 2) Check that the lid is securely in place (safety interlock). 3) Verify the power cord is firmly plugged in. 4) Try a different outlet. If the blender makes a grinding noise, the blade assembly may need replacement — contact support for a replacement part.",
    keywords: [
      "blender",
      "kitchenpro",
      "troubleshoot",
      "won't start",
      "noise",
      "blade",
    ],
  },
];

export interface ReturnPolicy {
  category: string;
  returnWindow: string;
  conditions: string;
  refundMethod: string;
}

export const returnPolicies: Record<string, ReturnPolicy> = {
  electronics: {
    category: "electronics",
    returnWindow: "30 days",
    conditions:
      "Item must be in original packaging with all accessories. Opened items subject to a 15% restocking fee.",
    refundMethod: "Original payment method within 5-7 business days.",
  },
  furniture: {
    category: "furniture",
    returnWindow: "14 days",
    conditions:
      "Item must be unassembled and in original packaging. Assembled furniture cannot be returned unless defective.",
    refundMethod: "Original payment method within 10-14 business days.",
  },
  footwear: {
    category: "footwear",
    returnWindow: "45 days",
    conditions:
      "Items must be unworn with original tags attached. Worn shoes can only be exchanged for the same item in a different size.",
    refundMethod: "Original payment method or store credit within 5-7 business days.",
  },
  appliances: {
    category: "appliances",
    returnWindow: "30 days",
    conditions:
      "Item must be in original packaging. Used appliances can be returned if defective. A prepaid return label will be provided.",
    refundMethod: "Original payment method within 7-10 business days.",
  },
};
