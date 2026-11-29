import { useState, useRef, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { MessageSquare, Send, X, AlertCircle, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { GROWTH_QUERY_KEY, type GrowthDataset } from "@/lib/growth-queries";
import { computeFunnelSummary } from "@/lib/analytics";

interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "error";
  content: string;
}

interface ChatPanelProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function ChatPanel({ mobileOpen, onCloseMobile }: ChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, sending]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || sending) return;

    const userMsg: ChatMessage = { id: crypto.randomUUID(), role: "user", content: text };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput("");
    setSending(true);

    try {
      const dataset = queryClient.getQueryData<GrowthDataset>(GROWTH_QUERY_KEY);
      const summary = dataset ? computeFunnelSummary(dataset.funnels) : null;

      const { data, error } = await supabase.functions.invoke("chat", {
        body: {
          message: text,
          history: nextHistory
            .filter((m) => m.role !== "error")
            .map((m) => ({ role: m.role, content: m.content })),
          context: summary
            ? {
                totals: {
                  identified: summary.identified,
                  registered: summary.registered,
                  confirmed: summary.confirmed,
                  attended: summary.attended,
                  spend_inr: summary.spendInr,
                },
                campaigns_count: dataset?.campaigns.length ?? 0,
              }
            : undefined,
        },
      });

      if (error) {
        throw new Error(error.message || "Edge function 'chat' is not available yet.");
      }

      const replyText =
        typeof data === "string"
          ? data
          : (data?.reply ?? data?.message ?? data?.content ?? JSON.stringify(data));

      setMessages((prev) => [
        ...prev,
        { id: crypto.randomUUID(), role: "assistant", content: String(replyText) },
      ]);
    } catch (err) {
      const detail = err instanceof Error ? err.message : "Could not reach the 'chat' function.";
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "error",
          content: `Chat function unavailable (${detail}). Deploy the "chat" Edge Function to enable live answers.`,
        },
      ]);
    } finally {
      setSending(false);
    }
  }

  const panelContent = (
    <div className="flex h-full flex-col bg-card">
      <div className="flex items-center justify-between border-b border-border px-3 py-2.5">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-primary" />
          <div>
            <p className="text-xs font-semibold leading-tight text-foreground">Analyst Chat</p>
            <p className="font-mono text-[10px] text-muted-foreground">fn: chat</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          {messages.length > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-muted-foreground"
              onClick={() => setMessages([])}
              aria-label="Clear chat"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7 lg:hidden"
            onClick={onCloseMobile}
            aria-label="Close chat"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div ref={listRef} className="flex-1 space-y-2.5 overflow-y-auto p-3 text-xs">
        {messages.length === 0 && (
          <div className="rounded-md border border-dashed border-border bg-muted/40 p-3 text-muted-foreground">
            <p className="font-medium text-foreground">Ask about CampusFest 2025 growth</p>
            <p className="mt-1 leading-relaxed">
              Messages call the <code className="font-mono text-foreground">chat</code> Edge
              Function with live funnel totals. No API keys are stored in the browser.
            </p>
          </div>
        )}

        {messages.map((m) => (
          <div
            key={m.id}
            className={
              m.role === "user"
                ? "ml-6 rounded-md bg-primary px-3 py-2 text-primary-foreground"
                : m.role === "error"
                  ? "flex items-start gap-2 rounded-md border border-status-stop/30 bg-status-stop-bg px-3 py-2 text-status-stop"
                  : "mr-4 rounded-md border border-border bg-muted/50 px-3 py-2 text-foreground"
            }
          >
            {m.role === "error" && <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />}
            <p className="whitespace-pre-wrap leading-relaxed">{m.content}</p>
          </div>
        ))}

        {sending && (
          <div className="mr-4 rounded-md border border-border bg-muted/40 px-3 py-2 font-mono text-[11px] text-muted-foreground">
            Calling chat function...
          </div>
        )}
      </div>

      <form onSubmit={handleSend} className="border-t border-border p-2.5">
        <div className="flex items-center gap-1.5">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about campaigns, CPA, show rates..."
            className="h-8 flex-1 rounded-md border border-input bg-background px-2.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
            disabled={sending}
          />
          <Button type="submit" size="sm" className="h-8 px-2.5" disabled={sending || !input.trim()}>
            <Send className="h-3.5 w-3.5" />
            <span className="sr-only">Send</span>
          </Button>
        </div>
      </form>
    </div>
  );

  return (
    <>
      <aside
        aria-label="Docked analyst chat"
        className="hidden lg:fixed lg:inset-y-0 lg:right-0 lg:top-12 lg:z-20 lg:flex lg:w-80 lg:flex-col lg:border-l lg:border-border xl:w-88"
      >
        {panelContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex justify-end bg-foreground/25 lg:hidden">
          <div className="h-full w-full max-w-sm border-l border-border shadow-lg">
            {panelContent}
          </div>
        </div>
      )}
    </>
  );
}