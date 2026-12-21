"use client";

import { useEffect, useRef, useState } from "react";
import { MessageCircle, X, Send, Sparkles, ArrowUpRight, LoaderCircle, RotateCcw } from "lucide-react";

type ChatMessage = { role: "user" | "assistant"; content: string };
const suggestions = [
  "What does Ekhaya Technologies offer?",
  "Which platform is right for my business?",
  "I need help getting started",
];
const welcome = "Welcome! It's lovely to have you here. I'm Luxolo, your Ekhaya guide. I can help you explore our platforms, understand what they do, and find the right next step for your business. What can I help you with today?";

export default function LuxoloAssistant() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const [failedQuestion, setFailedQuestion] = useState<string | null>(null);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("askLuxolo") === "1") {
      setOpen(true);
      const url = new URL(window.location.href);
      url.searchParams.delete("askLuxolo");
      window.history.replaceState({}, "", url.toString());
    }
  }, []);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
      inputRef.current?.focus();
    }
  }, [open, messages, loading]);

  useEffect(() => {
    if (!open) return;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        launcherRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [open]);

  async function sendMessage(text = draft, history = messages) {
    const content = text.trim();
    if (!content || loading || content.length > 1_200) return;

    const next: ChatMessage[] = [...history, { role: "user", content }];
    setFailedQuestion(null);
    setMessages(next);
    setDraft("");
    setLoading(true);

    try {
      const response = await fetch("/api/luxolo/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next.slice(-10) }),
      });
      const data: { reply?: string; error?: string } = await response.json();
      if (!response.ok || typeof data.reply !== "string" || !data.reply.trim()) {
        throw new Error(data.error || "I couldn't reach the help service just now.");
      }
      setMessages([...next, { role: "assistant", content: data.reply.trim() }]);
      setFailedQuestion(null);
    } catch (error) {
      setMessages([...next, {
        role: "assistant",
        content: error instanceof Error ? error.message : "Something went wrong. Please try again.",
      }]);
      setFailedQuestion(content);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  }

  return (
    <>
      <button ref={launcherRef} className="luxolo-launcher" onClick={() => setOpen(true)} aria-label="Open Luxolo help assistant">
        <MessageCircle size={23} /><span>Ask Luxolo</span>
      </button>
      {open && (
        <section className="luxolo-panel" role="dialog" aria-modal="false" aria-label="Ask Luxolo assistant">
          <header className="luxolo-panel-head">
            <div className="luxolo-avatar"><Sparkles size={20} /></div>
            <div className="luxolo-head-copy"><strong>Luxolo</strong><span>Your Ekhaya guide · Here to help</span></div>
            {messages.length > 0 && (
              <button className="luxolo-close" onClick={() => { setMessages([]); setFailedQuestion(null); }} disabled={loading} aria-label="Start a new conversation" title="New chat">
                <RotateCcw size={17} />
              </button>
            )}
            <button className="luxolo-close" onClick={() => setOpen(false)} aria-label="Close Luxolo"><X size={20} /></button>
          </header>
          <div className="luxolo-chat">
            {messages.length === 0 ? (
              <div className="luxolo-welcome">
                <div className="luxolo-greeting">Sawubona 👋</div><p>{welcome}</p>
                <div className="luxolo-suggestions">
                  {suggestions.map((item) => <button key={item} onClick={() => sendMessage(item)} disabled={loading}>{item}<ArrowUpRight size={14} /></button>)}
                </div>
              </div>
            ) : (
              <div className="luxolo-messages" role="log" aria-live="polite" aria-relevant="additions text">
                {messages.map((message, index) => (
                  <div key={index} className={`luxolo-message ${message.role}`}><span>{message.content}</span></div>
                ))}
                {loading && <div className="luxolo-message assistant luxolo-typing"><LoaderCircle size={16} /> Luxolo is thinking…</div>}
                {failedQuestion && !loading && <button className="luxolo-retry" type="button" onClick={() => void sendMessage(failedQuestion, messages.slice(0, -1))}>Try again</button>}
              </div>
            )}
            <div ref={endRef} />
          </div>
          <form className="luxolo-compose" onSubmit={(event) => { event.preventDefault(); void sendMessage(); }}>
            <input ref={inputRef} value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Ask Luxolo a question…" aria-label="Message Luxolo" maxLength={1_200} disabled={loading} />
            <button type="submit" disabled={loading || !draft.trim()} aria-label="Send message"><Send size={17} /></button>
          </form>
          <div className="luxolo-disclaimer">Luxolo can make mistakes. For account-specific support, please sign in to your platform.</div>
        </section>
      )}
    </>
  );
}
