import React, { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import {
  ArrowUpRight,
  Bot,
  Loader2,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { Link } from "@/components/AppLink";
import { useAppState } from "@/components/AppStateProvider";
import { askAssistant } from "@/services/api";
import type { AssistantItem } from "@/types/trendshift";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  items?: AssistantItem[];
  suggestions?: string[];
}

const DEFAULT_SUGGESTIONS = [
  "Top trending today",
  "AI & LLM repos",
  "Top languages",
  "Trending developers",
];

function createWelcomeMessage(username?: string): ChatMessage {
  const greeting = username
    ? `Assalam-o-Alaikum, ${username}!`
    : "Assalam-o-Alaikum!";

  return {
    id: "welcome",
    role: "assistant",
    text: `${greeting} I'm your Trendshift AI Assistant. Ask me to find trending repositories, search by topic or tech stack, check top languages, or help you navigate the app.`,
    suggestions: DEFAULT_SUGGESTIONS,
  };
}

export function AiAssistant() {
  const { pathname } = useLocation();
  const { user } = useAppState();
  const accountName = user?.username?.trim() || "";
  const formattedName = accountName
    ? accountName.charAt(0).toUpperCase() + accountName.slice(1)
    : "";
  const buttonLabel = formattedName ? `Hi ${formattedName}` : "AI Assistant";
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    createWelcomeMessage(formattedName || undefined),
  ]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].id === "welcome") {
        return [createWelcomeMessage(formattedName || undefined)];
      }
      return prev;
    });
  }, [formattedName]);

  useEffect(() => {
    if (open) {
      scrollRef.current?.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [messages, open, loading]);

  useEffect(() => {
    if (open) {
      inputRef.current?.focus();
    }
  }, [open]);

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      text: trimmed,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await askAssistant(trimmed, pathname);
      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-${Date.now()}`,
          role: "assistant",
          text: res.reply,
          items: res.items,
          suggestions: res.suggestions,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `error-${Date.now()}`,
          role: "assistant",
          text: "Could not reach the Trendshift API right now. Please make sure the backend server is running and try again.",
          suggestions: ["Top trending today", "Help & guide"],
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void sendMessage(input);
  }

  function handleReset() {
    setMessages([createWelcomeMessage(formattedName || undefined)]);
    setInput("");
  }

  return (
    <>
      {open && (
        <section
          aria-label={formattedName ? `Hi ${formattedName} AI Assistant` : "Trendshift AI Assistant"}
          className="surface-card bg-card shadow-overlay fixed right-4 bottom-36 z-50 flex max-h-[min(560px,calc(100vh-10rem))] w-[min(400px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl lg:right-6 lg:bottom-20"
        >
          <header className="border-border/60 bg-resting/50 flex items-center justify-between border-b px-4 py-3">
            <div className="flex items-center gap-2.5">
              <span className="bg-primary text-primary-foreground inline-flex size-9 items-center justify-center rounded-xl shadow-[0_8px_18px_-10px_hsl(var(--primary)/0.8)]">
                <Sparkles className="size-4" />
              </span>
              <div>
                <h2 className="text-sm leading-tight font-semibold tracking-[-0.01em]">
                  {formattedName ? `Hi ${formattedName} · AI` : "Trendshift AI"}
                </h2>
                <p className="text-muted-foreground text-[11px]">
                  Live repository &amp; navigation helper
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleReset}
                title="Reset conversation"
                aria-label="Reset conversation"
                className="text-muted-foreground hover:bg-resting hover:text-foreground focus-ring inline-flex size-8 items-center justify-center rounded-lg transition-colors"
              >
                <RotateCcw className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                title="Close AI Assistant"
                aria-label="Close AI Assistant"
                className="text-muted-foreground hover:bg-resting hover:text-foreground focus-ring inline-flex size-8 items-center justify-center rounded-lg transition-colors"
              >
                <X className="size-4" />
              </button>
            </div>
          </header>

          <div
            ref={scrollRef}
            className="flex-1 space-y-3 overflow-y-auto p-4 text-sm"
          >
            {messages.map((msg, idx) => {
              const isLatest = idx === messages.length - 1;
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col gap-2 ${
                    msg.role === "user" ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-[88%] rounded-xl px-3.5 py-2.5 leading-relaxed ${
                      msg.role === "user"
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-foreground"
                    }`}
                  >
                    {msg.text}
                  </div>

                  {msg.items && msg.items.length > 0 && (
                    <div className="flex w-full flex-col gap-1.5">
                      {msg.items.map((item) => (
                        <Link
                          key={`${msg.id}-${item.href}-${item.title}`}
                          href={item.href}
                          className="border-border bg-card hover:border-primary hover:bg-accent/50 group flex items-center justify-between gap-2 rounded-lg border px-3 py-2 transition-colors"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold">
                              {item.title}
                            </p>
                            {item.subtitle && (
                              <p className="text-muted-foreground truncate text-[11px]">
                                {item.subtitle}
                              </p>
                            )}
                          </div>
                          <ArrowUpRight className="text-muted-foreground group-hover:text-primary size-3.5 shrink-0 transition-colors" />
                        </Link>
                      ))}
                    </div>
                  )}

                  {isLatest &&
                    msg.role === "assistant" &&
                    msg.suggestions &&
                    msg.suggestions.length > 0 &&
                    !loading && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {msg.suggestions.map((suggestion) => (
                          <button
                            key={suggestion}
                            type="button"
                            onClick={() => void sendMessage(suggestion)}
                            className="border-border bg-card text-muted-foreground hover:border-primary hover:bg-accent hover:text-foreground focus-ring rounded-full border px-2.5 py-1 text-xs transition-colors"
                          >
                            {suggestion}
                          </button>
                        ))}
                      </div>
                    )}
                </div>
              );
            })}

            {loading && (
              <div className="bg-muted text-muted-foreground inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs">
                <Loader2 className="size-3.5 animate-spin" />
                <span>Searching Trendshift...</span>
              </div>
            )}
          </div>

          <form
            onSubmit={handleSubmit}
            className="border-border/60 bg-card flex items-center gap-2 border-t p-3"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about repos, topics, stats..."
              disabled={loading}
              className="border-border/70 bg-field text-foreground placeholder:text-muted-foreground/75 focus:border-primary/45 focus-ring h-10 min-w-0 flex-1 rounded-xl border px-3 text-sm outline-none transition-colors"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message"
              className="btn-primary focus-ring inline-flex size-10 shrink-0 items-center justify-center rounded-xl transition-all disabled:opacity-50"
            >
              <Send className="size-4" />
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={open ? `Close ${buttonLabel}` : `Open ${buttonLabel}`}
        aria-expanded={open}
        className="btn-primary focus-ring fixed right-4 bottom-24 z-40 inline-flex max-w-[200px] items-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold transition-all hover:scale-[1.03] active:scale-[0.98] max-sm:size-12 max-sm:justify-center max-sm:rounded-full max-sm:p-0 sm:bottom-20 lg:right-6 lg:bottom-6"
      >
        {open ? <X className="size-4 shrink-0" /> : <Bot className="size-4 shrink-0" />}
        <span className="hidden truncate sm:inline">{buttonLabel}</span>
      </button>
    </>
  );
}
