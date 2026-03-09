"use client";

import { orders } from "@/agent/data";
import { currentUser } from "@/agent/user";

const TOOL_LABELS: Record<string, string> = {
  listOrders: "List Orders",
  lookupOrder: "Order Lookup",
  searchKnowledgeBase: "Knowledge Base",
  checkReturnPolicy: "Return Policy",
};

const STATUS_CONFIG: Record<
  string,
  { dot: string; text: string; label: string }
> = {
  processing: {
    dot: "bg-amber-400",
    text: "text-amber-400",
    label: "Processing",
  },
  shipped: {
    dot: "bg-blue-400",
    text: "text-blue-400",
    label: "Shipped",
  },
  delivered: {
    dot: "bg-success",
    text: "text-success",
    label: "Delivered",
  },
  returned: {
    dot: "bg-muted",
    text: "text-muted",
    label: "Returned",
  },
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

interface InspectorProps {
  messages: Array<{
    id: string;
    role: string;
    parts?: Array<Record<string, unknown>>;
  }>;
  status: string;
}

export function Inspector({ messages, status }: InspectorProps) {
  const isActive = status === "streaming" || status === "submitted";

  // Extract tool invocations from assistant messages
  const toolCalls = messages
    .filter((m) => m.role === "assistant")
    .flatMap((m) =>
      (m.parts ?? []).filter(isToolPart).map((p) => ({
        toolCallId: String(p.toolCallId),
        toolName: getToolName(p),
        input: (p.input as Record<string, unknown>) ?? {},
        state: String(p.state),
        output: p.output,
      }))
    );

  // Track which order IDs the agent has referenced
  const referencedOrderIds = new Set(
    toolCalls
      .filter((tc) => tc.toolName === "lookupOrder")
      .map((tc) => String(tc.input.orderId ?? "").toUpperCase())
  );

  // Get Chris's orders
  const userOrders = currentUser.orderIds
    .map((id) => orders[id])
    .filter(Boolean);

  return (
    <div className="flex h-full flex-col border-l border-border bg-background/80">
      {/* Header */}
      <div className="flex items-center gap-2.5 border-b border-border px-4 py-3">
        <span
          className={`h-2 w-2 rounded-full ${
            isActive ? "bg-accent animate-pulse-dot" : "bg-dim/50"
          }`}
        />
        <span className="text-[11px] font-semibold text-foreground/70 uppercase tracking-widest">
          Agent Inspector
        </span>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="px-4 py-4 space-y-6">
          {/* User Context */}
          <Section label="User">
            <div className="flex items-center gap-3 rounded-lg bg-surface/80 p-3 border border-border">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-accent/12 text-accent text-xs font-semibold shrink-0">
                {currentUser.initials}
              </div>
              <div className="min-w-0">
                <div className="text-sm font-medium text-foreground">
                  {currentUser.name}
                </div>
                <div className="text-xs text-dim truncate">
                  {currentUser.email}
                </div>
              </div>
            </div>
          </Section>

          {/* Orders */}
          <Section label="Orders">
            <div className="space-y-1.5">
              {userOrders.map((order) => {
                const referenced = referencedOrderIds.has(order.id);
                const cfg =
                  STATUS_CONFIG[order.status] ?? STATUS_CONFIG.processing;
                return (
                  <div
                    key={order.id}
                    className={`rounded-lg p-2.5 border transition-all duration-500 ${
                      referenced
                        ? "border-accent/25 bg-accent/[0.04] shadow-[0_0_12px_-4px_rgba(229,72,77,0.15)]"
                        : "border-border bg-surface/40"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono font-medium text-muted">
                            {order.id}
                          </span>
                          {referenced && (
                            <span className="text-[9px] text-accent font-semibold uppercase tracking-wider animate-fade-in">
                              Active
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-dim mt-0.5 truncate">
                          {order.product}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`}
                        />
                        <span
                          className={`text-[10px] font-medium ${cfg.text}`}
                        >
                          {cfg.label}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </Section>

          {/* Activity Log */}
          <Section label="Activity">
            {toolCalls.length === 0 ? (
              <p className="text-xs text-dim/60 italic py-2">
                No agent activity yet. Send a message to begin.
              </p>
            ) : (
              <div className="space-y-2">
                {toolCalls.map((tc) => (
                  <ActivityCard key={tc.toolCallId} toolCall={tc} />
                ))}
              </div>
            )}
          </Section>
        </div>
      </div>
    </div>
  );
}

function Section({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h3 className="text-[10px] font-semibold text-dim/70 uppercase tracking-[0.1em] mb-2.5">
        {label}
      </h3>
      {children}
    </section>
  );
}

function ActivityCard({
  toolCall,
}: {
  toolCall: {
    toolCallId: string;
    toolName: string;
    input: Record<string, unknown>;
    state: string;
    output?: unknown;
  };
}) {
  const label = TOOL_LABELS[toolCall.toolName] || toolCall.toolName;
  const isComplete = toolCall.state === "output-available";

  return (
    <div className="rounded-lg border border-border bg-surface/50 overflow-hidden animate-scale-in">
      <div className="flex items-center gap-2 px-3 py-2">
        <span
          className={`h-2 w-2 shrink-0 rounded-full ${
            isComplete ? "bg-success" : "bg-accent animate-pulse-dot"
          }`}
        />
        <span className="text-xs font-semibold text-foreground/80">
          {label}
        </span>
        <span className="ml-auto text-[10px] text-dim">
          {isComplete ? "Completed" : "Running…"}
        </span>
      </div>
      <div className="border-t border-border px-3 py-2.5 space-y-2.5">
        <div>
          <div className="text-[9px] font-semibold text-dim/60 uppercase tracking-wider mb-1">
            Input
          </div>
          <div className="space-y-0.5">
            {Object.entries(toolCall.input).map(([key, value]) => (
              <div key={key} className="flex gap-2 text-[11px] font-mono">
                <span className="text-dim shrink-0">{key}:</span>
                <span className="text-muted">{JSON.stringify(value)}</span>
              </div>
            ))}
          </div>
        </div>
        {isComplete && toolCall.output != null && (
          <div>
            <div className="text-[9px] font-semibold text-dim/60 uppercase tracking-wider mb-1">
              Output
            </div>
            <pre className="text-[10px] font-mono text-dim/70 leading-relaxed max-h-36 overflow-auto whitespace-pre-wrap rounded bg-background/50 p-2 border border-border/50">
              {JSON.stringify(toolCall.output, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
