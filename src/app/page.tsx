"use client";

import { useState } from "react";
import { SupportDemo } from "@/components/support-demo";
import { currentUser } from "@/agent/user";

/* ── Pre-built conversations for demo ── */

const PREBUILT_CHATS: Record<
  string,
  { title: string; time: string; messages: Array<Record<string, unknown>> }
> = {
  "1": {
    title: "Order Status - ORD-1234",
    time: "2 min ago",
    messages: [
      {
        id: "pre-1-u1",
        role: "user",
        parts: [
          { type: "text", text: "Can you check the status of order ORD-1234?" },
        ],
      },
      {
        id: "pre-1-a1",
        role: "assistant",
        parts: [
          {
            type: "tool-lookupOrder",
            toolCallId: "pre_call_1",
            state: "output-available",
            input: { orderId: "ORD-1234" },
            output: {
              found: true,
              id: "ORD-1234",
              customerName: "Alex Johnson",
              product: 'Acme UltraSound Speaker 3000 - 15" Bluetooth',
              category: "electronics",
              status: "shipped",
              trackingNumber: "1Z999AA10123456784",
              orderDate: "2025-01-10",
              estimatedDelivery: "2025-01-17",
            },
          },
          {
            type: "text",
            text: 'Hello Alex! I\'ve checked the status of your order **ORD-1234**. It includes the **Acme UltraSound Speaker 3000 - 15" Bluetooth** and is currently marked as **shipped**.\n\n- **Tracking Number:** 1Z999AA10123456784\n- **Order Date:** January 10, 2025\n- **Estimated Delivery:** January 17, 2025\n\nIf you have any further questions or need assistance, feel free to ask!\n\n---suggestions---\nTrack my shipment | Can you give me real-time tracking details for ORD-1234?\nReturn this item | How do I return the Acme UltraSound Speaker?\nCheck other orders | What are the statuses of my other orders?\nContact shipping | The delivery is late, can you help?\n---end---',
          },
        ],
      },
    ],
  },
  "2": {
    title: "Return Policy Question",
    time: "1 hour ago",
    messages: [
      {
        id: "pre-2-u1",
        role: "user",
        parts: [
          {
            type: "text",
            text: "What's the return policy for electronics?",
          },
        ],
      },
      {
        id: "pre-2-a1",
        role: "assistant",
        parts: [
          {
            type: "tool-checkReturnPolicy",
            toolCallId: "pre_call_2",
            state: "output-available",
            input: { category: "electronics" },
            output: {
              found: true,
              category: "electronics",
              returnWindow: "30 days",
              conditions:
                "Item must be in original packaging with all accessories. Opened items subject to a 15% restocking fee.",
              refundMethod:
                "Original payment method within 5-7 business days.",
            },
          },
          {
            type: "text",
            text: "Based on our return policy for **electronics**, here are the details:\n\n- **Return Window:** 30 days from the date of purchase\n- **Conditions:** The item must be in its original packaging with all accessories included. Opened items are subject to a **15% restocking fee**.\n- **Refund Method:** Refunds are processed to your original payment method within **5-7 business days**.\n\nWould you like to start a return for one of your orders?\n\n---suggestions---\nReturn ORD-1234 | I'd like to return the speaker from order ORD-1234\nReturn ORD-5678 | I'd like to return the office chair from ORD-5678\nCheck furniture policy | What's the return policy for furniture?\nTalk to a human | Can I speak with a human agent about my return?\n---end---",
          },
        ],
      },
    ],
  },
  "3": {
    title: "Speaker Setup Help",
    time: "Yesterday",
    messages: [
      {
        id: "pre-3-u1",
        role: "user",
        parts: [
          {
            type: "text",
            text: "I need help setting up my new speaker",
          },
        ],
      },
      {
        id: "pre-3-a1",
        role: "assistant",
        parts: [
          {
            type: "tool-searchKnowledgeBase",
            toolCallId: "pre_call_3",
            state: "output-available",
            input: { query: "speaker setup bluetooth" },
            output: {
              found: true,
              results: [
                {
                  id: "KB-002",
                  title: "Setting Up Bluetooth on Acme Devices",
                  content:
                    "To pair your Acme device via Bluetooth: 1) Enable Bluetooth on your phone or computer. 2) Put your Acme device in pairing mode (usually by holding the Bluetooth button for 3 seconds). 3) Select your Acme device from the list of available devices. 4) Confirm the pairing code if prompted.",
                },
                {
                  id: "KB-001",
                  title: "How to Reset Your Acme UltraSound Speaker",
                  content:
                    "To reset your UltraSound Speaker: 1) Press and hold the power button for 10 seconds until the LED flashes red. 2) Release the button and wait 30 seconds. 3) Press the power button once to turn it back on. The speaker will enter pairing mode automatically.",
                },
              ],
            },
          },
          {
            type: "text",
            text: "I'd be happy to help you set up your new speaker, Alex! Here's how to connect it via **Bluetooth**:\n\n1. **Enable Bluetooth** on your phone or computer\n2. **Hold the Bluetooth button** on your speaker for 3 seconds to enter pairing mode\n3. **Select your Acme device** from the list of available Bluetooth devices\n4. **Confirm the pairing code** if prompted\n\nIf the speaker doesn't appear in the list, you can try a **factory reset**: press and hold the power button for 10 seconds until the LED flashes red, then release and wait 30 seconds.\n\nLet me know if you run into any issues!\n\n---suggestions---\nSpeaker won't pair | My speaker isn't showing up in Bluetooth devices\nReset my speaker | How do I factory reset the UltraSound Speaker?\nCheck warranty | Is my speaker still under warranty?\nOrder accessories | Can I order replacement parts for my speaker?\n---end---",
          },
        ],
      },
    ],
  },
  "4": {
    title: "Warranty Inquiry",
    time: "2 days ago",
    messages: [
      {
        id: "pre-4-u1",
        role: "user",
        parts: [
          {
            type: "text",
            text: "What does the warranty cover for my purchase?",
          },
        ],
      },
      {
        id: "pre-4-a1",
        role: "assistant",
        parts: [
          {
            type: "tool-searchKnowledgeBase",
            toolCallId: "pre_call_4",
            state: "output-available",
            input: { query: "warranty coverage" },
            output: {
              found: true,
              results: [
                {
                  id: "KB-003",
                  title: "Acme Warranty Coverage",
                  content:
                    "All Acme products come with a 1-year limited warranty covering manufacturing defects. Electronics have an extended 2-year warranty. Warranty does not cover physical damage, water damage, or normal wear and tear. To file a warranty claim, contact support with your order number and a description of the issue.",
                },
              ],
            },
          },
          {
            type: "text",
            text: "Great question, Alex! Here's what our warranty covers:\n\n- **Standard Warranty:** All Acme products include a **1-year limited warranty** covering manufacturing defects\n- **Electronics:** Extended to **2 years** for all electronics purchases\n- **Not Covered:** Physical damage, water damage, or normal wear and tear\n\nTo file a warranty claim, just provide your **order number** and a description of the issue. Since your speaker (ORD-1234) is an electronics product, it's covered for **2 full years**.\n\nWould you like to file a warranty claim?\n\n---suggestions---\nFile a claim | I'd like to file a warranty claim for my speaker\nCheck order status | Can you check if my ORD-1234 is still in warranty?\nReturn instead | I'd rather return the item instead\nOther products | What about warranty on my office chair?\n---end---",
          },
        ],
      },
    ],
  },
};

export default function Home() {
  const [chatKey, setChatKey] = useState(0);
  const [activeChat, setActiveChat] = useState<string | null>(null);

  const handleNewChat = () => {
    setChatKey((k) => k + 1);
    setActiveChat(null);
  };

  const handleSelectChat = (id: string) => {
    setActiveChat(id);
    setChatKey((k) => k + 1);
  };

  const initialMessages = activeChat
    ? (PREBUILT_CHATS[activeChat]?.messages as never[])
    : undefined;

  return (
    <div className="flex h-screen bg-background">
      {/* ── Sidebar ── */}
      <aside className="w-[240px] shrink-0 border-r border-border flex flex-col bg-surface/30">
        {/* Brand + new chat */}
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-border">
          <button
            onClick={handleNewChat}
            className="text-sm font-semibold tracking-tight text-foreground hover:text-accent transition-colors cursor-pointer"
          >
            Acme<span className="text-accent">.</span>
          </button>
          <button
            onClick={handleNewChat}
            className="flex h-6 w-6 items-center justify-center rounded-md border border-border text-dim hover:text-foreground hover:bg-elevated/60 transition-all cursor-pointer"
            title="New chat"
          >
            <svg
              className="h-3.5 w-3.5"
              viewBox="0 0 14 14"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            >
              <path d="M7 2v10M2 7h10" />
            </svg>
          </button>
        </div>

        {/* Chat list */}
        <div className="flex-1 overflow-y-auto py-2 px-2 space-y-0.5">
          {/* New chat */}
          <button
            onClick={handleNewChat}
            className={`w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-left transition-colors cursor-pointer ${
              activeChat === null
                ? "bg-accent/10 text-foreground"
                : "text-muted hover:bg-elevated/40 hover:text-foreground"
            }`}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-success shrink-0" />
            <span className="text-xs font-medium truncate">New Chat</span>
          </button>

          {/* Divider */}
          <div className="pt-2 pb-1 px-3">
            <span className="text-[9px] font-semibold text-dim/50 uppercase tracking-[0.1em]">
              Recent
            </span>
          </div>

          {/* Previous chats */}
          {Object.entries(PREBUILT_CHATS).map(([id, chat]) => (
            <button
              key={id}
              onClick={() => handleSelectChat(id)}
              className={`w-full flex items-center justify-between rounded-lg px-3 py-2 text-left transition-colors cursor-pointer ${
                activeChat === id
                  ? "bg-elevated/60 text-foreground"
                  : "text-muted hover:bg-elevated/40 hover:text-foreground"
              }`}
            >
              <span className="text-xs truncate">{chat.title}</span>
              <span className="text-[10px] text-dim shrink-0 ml-2">
                {chat.time}
              </span>
            </button>
          ))}
        </div>

        {/* User profile at bottom */}
        <div className="border-t border-border px-3 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-accent/12 text-accent text-[10px] font-semibold shrink-0">
              {currentUser.initials}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-medium text-foreground truncate">
                {currentUser.name}
              </div>
              <div className="text-[10px] text-dim truncate">
                {currentUser.email}
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* ── Main content ── */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="flex items-center justify-between border-b border-border px-5 py-3">
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-medium text-dim">Support</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-success" />
            <span className="text-[11px] text-dim">Online</span>
          </div>
        </header>
        <main className="flex flex-1 overflow-hidden">
          <SupportDemo key={chatKey} initialMessages={initialMessages} />
        </main>
      </div>
    </div>
  );
}
