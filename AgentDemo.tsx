"use client";
import { useState, useRef, useEffect } from "react";

type Message = { role: "user" | "assistant"; content: string };

const AGENTS = [
  { id: "seo", label: "SEO Agent", icon: "📈", color: "#C9A84C" },
  { id: "ads", label: "Ads Agent", icon: "🎯", color: "#60A5FA" },
  { id: "website", label: "Website Agent", icon: "🌐", color: "#A78BFA" },
];

const INITIAL_MESSAGES: Record<string, string> = {
  seo: "Hi, I'm the Nbrhd SEO Agent. Tell me your business and target audience — I'll build a keyword strategy and content plan to grow your organic traffic.",
  ads: "Hi, I'm the Nbrhd Paid Ads Agent. Describe your business and what you're trying to achieve — I'll outline a campaign structure and write some ad copy.",
  website: "Hi, I'm the Nbrhd Website Agent. Share your URL or describe your business — I'll audit your conversion rate and rewrite your hero section.",
};

export function AgentDemo() {
  const [activeAgent, setActiveAgent] = useState("seo");
  const [messages, setMessages] = useState<Message[]>([
    { role: "assistant", content: INITIAL_MESSAGES["seo"] },
  ]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const switchAgent = (id: string) => {
    setActiveAgent(id);
    setMessages([{ role: "assistant", content: INITIAL_MESSAGES[id] }]);
    setInput("");
  };

  const send = async () => {
    if (!input.trim() || streaming) return;
    const userMsg: Message = { role: "user", content: input };
    const history = [...messages, userMsg];
    setMessages(history);
    setInput("");
    setStreaming(true);

    // Add empty assistant message to stream into
    setMessages([...history, { role: "assistant", content: "" }]);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: history.map((m) => ({ role: m.role, content: m.content })),
          agent: activeAgent,
        }),
      });

      if (!res.body) throw new Error("No stream");
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let full = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        full += decoder.decode(value, { stream: true });
        setMessages([...history, { role: "assistant", content: full }]);
      }
    } catch {
      setMessages([...history, { role: "assistant", content: "Connection error — please try again." }]);
    }
    setStreaming(false);
  };

  const agent = AGENTS.find((a) => a.id === activeAgent)!;

  return (
    <section className="py-16 px-8">
      <div className="max-w-4xl mx-auto">
        <p className="text-xs tracking-widest uppercase mb-3" style={{ color: "#C9A84C" }}>
          Live Demo
        </p>
        <h2 className="text-3xl font-bold text-cream mb-2">Talk to an agent</h2>
        <p className="text-gray-400 text-sm mb-8">
          These are real AI agents. Describe your business and watch them work.
        </p>

        {/* Agent switcher */}
        <div className="flex gap-3 mb-6">
          {AGENTS.map((a) => (
            <button
              key={a.id}
              onClick={() => switchAgent(a.id)}
              className="flex items-center gap-2 px-4 py-2 rounded-full text-sm transition-all"
              style={{
                background: activeAgent === a.id ? `${a.color}20` : "transparent",
                border: `1px solid ${activeAgent === a.id ? a.color : "rgba(255,255,255,0.1)"}`,
                color: activeAgent === a.id ? a.color : "#9CA3AF",
                cursor: "pointer",
                fontFamily: "inherit",
              }}
            >
              <span>{a.icon}</span> {a.label}
            </button>
          ))}
        </div>

        {/* Chat UI */}
        <div
          className="rounded-2xl overflow-hidden flex flex-col"
          style={{
            background: "#111827",
            border: "1px solid rgba(201,168,76,0.1)",
            height: 520,
          }}
        >
          {/* Header */}
          <div
            className="flex items-center gap-3 px-6 py-4"
            style={{ borderBottom: "1px solid rgba(201,168,76,0.08)" }}
          >
            <span className="text-2xl">{agent.icon}</span>
            <div>
              <div className="text-sm font-bold text-cream">{agent.label}</div>
              <div className="text-xs flex items-center gap-1.5" style={{ color: "#10B981" }}>
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-green-500" />
                Active
              </div>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-4">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`max-w-[80%] rounded-xl px-4 py-3 text-sm leading-relaxed agent-prose ${
                  m.role === "user" ? "self-end" : "self-start"
                }`}
                style={{
                  background:
                    m.role === "user"
                      ? "rgba(201,168,76,0.15)"
                      : "#1a2640",
                  border:
                    m.role === "user"
                      ? "1px solid rgba(201,168,76,0.25)"
                      : "1px solid rgba(255,255,255,0.06)",
                  color: "#F5F0E8",
                  whiteSpace: "pre-wrap",
                }}
              >
                {m.content || (streaming && i === messages.length - 1 ? (
                  <span className="opacity-50">Thinking…</span>
                ) : null)}
              </div>
            ))}
            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <div
            className="flex gap-3 px-6 py-4"
            style={{ borderTop: "1px solid rgba(201,168,76,0.08)" }}
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && send()}
              placeholder={
                activeAgent === "seo"
                  ? "e.g. I run a roofing company in Manchester targeting homeowners…"
                  : activeAgent === "ads"
                  ? "e.g. We sell solar panels to UK homeowners, budget £5k/month…"
                  : "e.g. My homepage is www.example.com — what should I improve?"
              }
              className="flex-1 rounded-lg px-4 py-2.5 text-sm text-cream placeholder-gray-600"
              style={{
                background: "#1a2640",
                border: "1px solid rgba(201,168,76,0.2)",
                outline: "none",
                fontFamily: "inherit",
              }}
            />
            <button
              onClick={send}
              disabled={streaming || !input.trim()}
              className="px-5 py-2.5 rounded-lg text-sm font-bold transition-opacity"
              style={{
                background: "#C9A84C",
                color: "#0B1120",
                cursor: streaming ? "wait" : "pointer",
                opacity: streaming || !input.trim() ? 0.5 : 1,
                fontFamily: "inherit",
              }}
            >
              {streaming ? "…" : "Send →"}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
