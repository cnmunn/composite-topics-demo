"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { Inspector } from "./inspector";
import { Markdown } from "./markdown";

const TOOL_LABELS: Record<string, string> = {
  listOrders: "List Orders",
  lookupOrder: "Order Lookup",
  searchKnowledgeBase: "Knowledge Base",
  checkReturnPolicy: "Return Policy",
};

function isToolPart(p: Record<string, unknown>): boolean {
  return (
    typeof p.type === "string" &&
    p.type.startsWith("tool-") &&
    "toolCallId" in p
  );
}

function getToolName(p: Record<string, unknown>): string {
  return String(p.type).split("-").slice(1).join("-");
}

const SUGGESTIONS = [
  {
    label: "Track my order",
    prompt: "Can you check the status of order ORD-1234?",
  },
  {
    label: "Return policy",
    prompt: "What's the return policy for electronics?",
  },
  {
    label: "Product help",
    prompt: "I need help setting up my new speaker",
  },
  {
    label: "Warranty info",
    prompt: "What does the warranty cover for my purchase?",
  },
];

function parseSuggestions(text: string): {
  clean: string;
  suggestions: Array<{ label: string; prompt: string }>;
} {
  // Strip partial block still streaming (no ---end--- yet)
  const hasPartial = text.includes("---suggestions---") && !text.includes("---end---");
  if (hasPartial) {
    const clean = text.replace(/---suggestions---[\s\S]*$/, "").trim();
    return { clean, suggestions: [] };
  }

  const match = text.match(/---suggestions---\s*([\s\S]*?)\s*---end---/);
  if (!match) return { clean: text, suggestions: [] };

  const clean = text.replace(/---suggestions---[\s\S]*?---end---/, "").trim();
  const suggestions = match[1]
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [label, ...rest] = line.split("|");
      return { label: label.trim(), prompt: rest.join("|").trim() };
    })
    .filter((s) => s.label && s.prompt);

  return { clean, suggestions };
}

/* ── Types ── */

interface MessagePart {
  type: string;
  [key: string]: unknown;
}

interface Message {
  id: string;
  role: string;
  parts?: MessagePart[];
}

interface RawMessage {
  role: "user" | "assistant" | "tool";
  content: string;
  tool_calls?: Array<{
    id: string;
    type: "function";
    function: { name: string; arguments: string };
  }>;
  tool_call_id?: string;
}

function generateId(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

/** Convert initialMessages (parts format) to raw OpenAI-format messages for multi-turn history */
function convertToRawMessages(msgs: Array<Record<string, unknown>>): RawMessage[] {
  const result: RawMessage[] = [];
  for (const msg of msgs) {
    if (msg.role === "user") {
      const text = ((msg.parts as Array<{ type: string; text?: string }>) ?? [])
        .filter((p) => p.type === "text")
        .map((p) => p.text || "")
        .join("");
      if (text) result.push({ role: "user", content: text });
    } else if (msg.role === "assistant") {
      const text = ((msg.parts as Array<{ type: string; text?: string }>) ?? [])
        .filter((p) => p.type === "text")
        .map((p) => p.text || "")
        .join("");
      if (text) result.push({ role: "assistant", content: text });
    }
  }
  return result;
}

/* ── useSupportChat hook ── */

function useSupportChat(initialMessages?: Array<Record<string, unknown>>) {
  const [messages, setMessages] = useState<Message[]>(() => {
    if (!initialMessages) return [];
    return initialMessages as unknown as Message[];
  });
  const [status, setStatus] = useState<"idle" | "submitted" | "streaming" | "ready">("idle");
  const [error, setError] = useState<Error | null>(null);

  // Persistent span ID for multi-turn conversation linking
  const spanIdRef = useRef<string | null>(null);
  // OpenAI-format message history for sending to API
  const rawMessagesRef = useRef<RawMessage[]>(
    initialMessages ? convertToRawMessages(initialMessages) : []
  );

  const sendMessage = useCallback(async ({ text }: { text: string }) => {
    setStatus("submitted");
    setError(null);

    const userMsg: Message = {
      id: generateId(),
      role: "user",
      parts: [{ type: "text", text }],
    };

    setMessages((prev) => [...prev, userMsg]);
    rawMessagesRef.current.push({ role: "user", content: text });

    const assistantId = generateId();

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: rawMessagesRef.current,
          parentSpanId: spanIdRef.current ?? undefined,
        }),
      });

      if (!response.ok) {
        const body = await response.text();
        throw new Error(`HTTP ${response.status}: ${body}`);
      }

      setStatus("streaming");

      // Add empty assistant message placeholder
      setMessages((prev) => [
        ...prev,
        { id: assistantId, role: "assistant", parts: [] },
      ]);

      // SSE parsing state
      let currentParts: MessagePart[] = [];
      let textPartIndex = -1;
      let accumulatedContent = "";

      const updateAssistant = (parts: MessagePart[]) => {
        setMessages((prev) =>
          prev.map((m) => (m.id === assistantId ? { ...m, parts } : m))
        );
      };

      const reader = response.body!.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let streamDone = false;

      while (!streamDone) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const data = line.slice(6).trim();

          if (data === "[DONE]") {
            rawMessagesRef.current.push({ role: "assistant", content: accumulatedContent });
            setStatus("ready");
            streamDone = true;
            break;
          }

          try {
            const event = JSON.parse(data) as {
              type: string;
              spanId?: string;
              tool_calls?: Array<{ id: string; name: string; arguments: string }>;
              tool?: string;
              tool_call_id?: string;
              result?: unknown;
              content?: string;
            };

            if (event.type === "span_id" && event.spanId) {
              spanIdRef.current = event.spanId;
            } else if (event.type === "tool_calls" && event.tool_calls) {
              // Push assistant message with tool_calls to raw history
              rawMessagesRef.current.push({
                role: "assistant",
                content: "",
                tool_calls: event.tool_calls.map((tc) => ({
                  id: tc.id,
                  type: "function" as const,
                  function: { name: tc.name, arguments: tc.arguments },
                })),
              });

              // Add tool parts to UI
              for (const tc of event.tool_calls) {
                const input = JSON.parse(tc.arguments || "{}") as Record<string, unknown>;
                currentParts = [
                  ...currentParts,
                  {
                    type: `tool-${tc.name}`,
                    toolCallId: tc.id,
                    state: "running",
                    input,
                  },
                ];
              }
              updateAssistant(currentParts);
            } else if (event.type === "tool_result" && event.tool_call_id) {
              // Push tool result to raw history
              rawMessagesRef.current.push({
                role: "tool",
                content: JSON.stringify(event.result),
                tool_call_id: event.tool_call_id,
              });

              // Update the matching tool part to completed
              currentParts = currentParts.map((p) =>
                p.toolCallId === event.tool_call_id
                  ? { ...p, state: "output-available", output: event.result }
                  : p
              );
              updateAssistant(currentParts);
            } else if (event.type === "content" && event.content) {
              accumulatedContent += event.content;

              // Create or update text part
              if (textPartIndex === -1) {
                textPartIndex = currentParts.length;
                currentParts = [...currentParts, { type: "text", text: event.content }];
              } else {
                currentParts = currentParts.map((p, i) =>
                  i === textPartIndex
                    ? { ...p, text: (p.text as string) + event.content }
                    : p
                );
              }
              updateAssistant(currentParts);
            }
          } catch {
            // Ignore JSON parse errors on malformed SSE lines
          }
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e : new Error("Unknown error"));
      setStatus("idle");
      // Remove the empty assistant message on error
      setMessages((prev) => prev.filter((m) => m.id !== assistantId));
      // Roll back the user message from raw history
      rawMessagesRef.current.pop();
    }
  }, []);

  return { messages, sendMessage, status, error };
}

/* ── SupportDemo component ── */

export function SupportDemo({
  initialMessages,
}: {
  initialMessages?: Array<Record<string, unknown>>;
}) {
  const { messages, sendMessage, status, error } = useSupportChat(initialMessages);
  const [input, setInput] = useState("");
  const [expandedTraces, setExpandedTraces] = useState<Set<string>>(
    new Set()
  );
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [inputFocused, setInputFocused] = useState(false);

  const isLoading = status === "streaming" || status === "submitted";
  const isEmpty = messages.length === 0;

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, status]);

  // Cmd+K to focus the input
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey && e.key === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    sendMessage({ text: input });
    setInput("");
  };

  const handleSuggestion = (prompt: string) => {
    if (isLoading) return;
    sendMessage({ text: prompt });
    setTimeout(() => inputRef.current?.focus(), 0);
  };

  const toggleTrace = (id: string) => {
    setExpandedTraces((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const lastMessage = messages[messages.length - 1];
  const showTyping =
    isLoading &&
    (!lastMessage ||
      lastMessage.role === "user" ||
      (lastMessage.role === "assistant" &&
        (!lastMessage.parts || lastMessage.parts.length === 0)));

  return (
    <div className="flex flex-1 overflow-hidden">
      {/* ── Chat Panel ── */}
      <div className="flex flex-1 flex-col min-w-0">
        <div ref={scrollRef} className="flex-1 overflow-y-auto dot-grid">
          {isEmpty ? (
            <div className="flex h-full items-center justify-center px-4">
              <div className="space-y-10 text-center animate-fade-in">
                <div className="space-y-3">
                  <h2 className="text-4xl font-semibold tracking-tight text-foreground">
                    Acme<span className="text-accent">.</span>
                  </h2>
                  <p className="text-base text-muted">
                    How can we help you today?
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-2 max-w-md mx-auto">
                  {SUGGESTIONS.map((s, i) => (
                    <button
                      key={i}
                      onClick={() => handleSuggestion(s.prompt)}
                      className="rounded-full border border-border px-5 py-2.5 text-sm text-muted transition-all duration-200 hover:border-accent/30 hover:text-foreground hover:bg-accent/5 animate-fade-in cursor-pointer"
                      style={{ animationDelay: `${i * 80 + 200}ms` }}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="mx-auto max-w-2xl space-y-5 px-6 py-6">
              {messages.map((message) => (
                <MessageBlock
                  key={message.id}
                  message={message as { id: string; role: string; parts?: Array<Record<string, unknown>> }}
                  expandedTraces={expandedTraces}
                  onToggleTrace={toggleTrace}
                />
              ))}
              {showTyping && <TypingIndicator />}
              {!isLoading &&
                !isEmpty &&
                lastMessage?.role === "assistant" &&
                (() => {
                  const lastText = (lastMessage.parts ?? [])
                    .filter((p: MessagePart) => p.type === "text" && Boolean(p.text))
                    .map((p: MessagePart) => p.text as string)
                    .join("");
                  const { suggestions } = parseSuggestions(lastText);
                  if (suggestions.length === 0) return null;
                  return (
                    <div className="flex flex-wrap gap-2 pt-2 animate-fade-in">
                      {suggestions.map((s, i) => (
                        <button
                          key={i}
                          onClick={() => handleSuggestion(s.prompt)}
                          className="rounded-full border border-border px-4 py-2 text-xs text-muted transition-all duration-200 hover:border-accent/30 hover:text-foreground hover:bg-accent/5 cursor-pointer"
                        >
                          {s.label}
                        </button>
                      ))}
                    </div>
                  );
                })()}
              {error && (
                <div className="animate-fade-in rounded-lg border border-accent/20 bg-accent/[0.06] px-4 py-3">
                  <p className="text-sm font-medium text-accent">
                    Something went wrong
                  </p>
                  <p className="mt-1 text-xs text-muted font-mono">
                    {error.message}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Input */}
        <div className="border-t border-border px-4 py-3 bg-background">
          <form onSubmit={handleSubmit} className="mx-auto max-w-2xl">
            <div className="flex items-center gap-3 rounded-xl border border-border bg-surface px-4 py-3 transition-all duration-200 focus-within:border-accent/25 focus-within:shadow-[0_0_0_1px_rgba(229,72,77,0.08)]">
              <div className="relative flex-1 min-w-0">
                <input
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onFocus={() => setInputFocused(true)}
                  onBlur={() => setInputFocused(false)}
                  placeholder="Send a message..."
                  className="w-full bg-transparent text-base text-foreground placeholder:text-dim outline-none"
                  autoFocus
                />
                {!inputFocused && !input && (
                  <kbd className="absolute left-[10.5rem] top-1/2 -translate-y-1/2 text-[11px] text-dim/50 border border-border rounded px-1.5 py-0.5 font-mono select-none pointer-events-none">
                    ⌘K
                  </kbd>
                )}
              </div>
              <div className="flex items-center gap-2">
                <kbd className={`hidden text-[11px] text-dim/50 border border-border rounded px-1.5 py-0.5 font-mono sm:inline-flex select-none transition-opacity duration-150 ${inputFocused && input ? "opacity-100" : "opacity-0"}`}>
                  ↵
                </kbd>
                <button
                  type="submit"
                  disabled={isLoading || !input.trim()}
                  className={`rounded-lg px-4 py-2 text-sm font-medium text-white transition-all duration-150 cursor-pointer ${
                    isLoading || !input.trim()
                      ? inputFocused
                        ? "bg-accent/40 cursor-not-allowed"
                        : "bg-accent/20 cursor-not-allowed"
                      : "bg-accent hover:bg-accent-hover"
                  }`}
                >
                  Send
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>

      {/* ── Inspector Panel ── */}
      <div className="w-[380px] shrink-0 hidden lg:block">
        <Inspector
          messages={
            messages as Array<{
              id: string;
              role: string;
              parts?: Array<Record<string, unknown>>;
            }>
          }
          status={status}
        />
      </div>
    </div>
  );
}

/* ─── Messages ─── */

function MessageBlock({
  message,
  expandedTraces,
  onToggleTrace,
}: {
  message: {
    id: string;
    role: string;
    parts?: Array<Record<string, unknown>>;
  };
  expandedTraces: Set<string>;
  onToggleTrace: (id: string) => void;
}) {
  if (message.role === "user") {
    const text = (message.parts ?? [])
      .filter(
        (p): p is { type: "text"; text: string } => p.type === "text"
      )
      .map((p) => p.text)
      .join("");
    if (!text) return null;
    return (
      <div className="flex justify-end animate-fade-in">
        <div className="max-w-[80%] rounded-xl border border-accent/10 bg-accent/[0.07] px-5 py-3 text-base text-foreground leading-relaxed">
          {text}
        </div>
      </div>
    );
  }

  if (message.role !== "assistant") return null;

  const parts = message.parts ?? [];

  // Separate tool parts and text parts
  const toolParts = parts.filter(isToolPart);
  const textParts = parts.filter(
    (p): p is { type: "text"; text: string } =>
      p.type === "text" && Boolean(p.text)
  );

  const hasOnlyToolCalls = toolParts.length > 0 && textParts.length === 0;

  return (
    <div className="space-y-3 animate-fade-in">
      {/* Inline tool traces */}
      {toolParts.map((part) => {
        const toolCallId = String(part.toolCallId);
        const toolName = getToolName(part);
        const label = TOOL_LABELS[toolName] || toolName;
        const isComplete = part.state === "output-available";
        const isExpanded = expandedTraces.has(toolCallId);

        return (
          <div
            key={toolCallId}
            className="rounded-lg border border-success/20 overflow-hidden animate-scale-in"
          >
            <button
              onClick={() => onToggleTrace(toolCallId)}
              className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left transition-colors duration-150 hover:bg-success/[0.04] cursor-pointer"
            >
              <span
                className={`h-2 w-2 shrink-0 rounded-full transition-colors ${
                  isComplete
                    ? "bg-success"
                    : "bg-success/60 animate-pulse-dot"
                }`}
              />
              <span className="text-sm font-medium text-success/90">
                {isComplete ? "Tool Call" : "Calling"}: {label}
              </span>
              <span className="ml-auto text-xs text-success/50">
                {isComplete ? "Completed" : "Running…"}
              </span>
              <svg
                className={`h-3.5 w-3.5 shrink-0 text-success/40 transition-transform duration-200 ${
                  isExpanded ? "rotate-180" : ""
                }`}
                viewBox="0 0 12 12"
                fill="none"
              >
                <path
                  d="M3 4.5L6 7.5L9 4.5"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
            {isExpanded && (
              <div className="border-t border-success/10 px-3.5 py-3 space-y-3 bg-success/[0.02]">
                <div>
                  <div className="text-[10px] font-semibold text-success/50 uppercase tracking-wider mb-1">
                    Input
                  </div>
                  <div className="space-y-0.5">
                    {part.input != null &&
                      typeof part.input === "object" &&
                      Object.entries(
                        part.input as Record<string, unknown>
                      ).map(([key, value]) => (
                        <div
                          key={key}
                          className="flex gap-2 text-xs font-mono"
                        >
                          <span className="text-success/40 shrink-0">
                            {key}:
                          </span>
                          <span className="text-success/70">
                            {JSON.stringify(value)}
                          </span>
                        </div>
                      ))}
                  </div>
                </div>
                {isComplete && part.output != null && (
                  <div>
                    <div className="text-[10px] font-semibold text-success/50 uppercase tracking-wider mb-1">
                      Output
                    </div>
                    <pre className="text-[11px] font-mono text-success/50 leading-relaxed max-h-40 overflow-auto whitespace-pre-wrap rounded bg-success/[0.04] p-2.5 border border-success/10">
                      {JSON.stringify(part.output, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}

      {/* "Working" indicator when only tool calls, no text yet */}
      {hasOnlyToolCalls &&
        toolParts.some((p) => p.state !== "result") && (
          <div className="flex items-center gap-2 py-1">
            <TypingIndicator />
          </div>
        )}

      {/* Text response (strip suggestions block) */}
      {textParts.map((part, i) => {
        const { clean } = parseSuggestions(part.text);
        if (!clean) return null;
        return <Markdown key={i} content={clean} />;
      })}
    </div>
  );
}

/* ─── Typing indicator ─── */

function TypingIndicator() {
  return (
    <div className="flex items-center gap-1.5 py-2 animate-fade-in">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="h-1.5 w-1.5 rounded-full bg-muted/40 animate-bounce"
          style={{
            animationDelay: `${i * 150}ms`,
            animationDuration: "0.9s",
          }}
        />
      ))}
    </div>
  );
}
