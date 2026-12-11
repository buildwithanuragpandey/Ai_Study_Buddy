import React, { useState } from "react";
import { motion } from "framer-motion";
import { Bot, Code2, FileSearch, GraduationCap, Lightbulb, RefreshCw, Send, ShieldAlert } from "lucide-react";
import { apiRequest } from "@/lib/api";
import { Button, Card } from "@/components/ui/Card";
import { TutorAvatarIllustration } from "@/components/ui/Illustrations";
import { Markdown } from "@/components/ui/Markdown";

const MODES = [
  { id: "concept", label: "Concept Tutor", desc: "Multi-level explanations & analogies", icon: Lightbulb },
  { id: "socratic", label: "Socratic Tutor", desc: "Guiding questions & hints", icon: Bot },
  { id: "exam_prep", label: "Exam Prep", desc: "Syllabus questions & rubrics", icon: GraduationCap },
  { id: "coding_mentor", label: "Coding Mentor", desc: "Debug, explain & practice code", icon: Code2 },
  { id: "research_assistant", label: "Research Assistant", desc: "Paper summaries & limitations", icon: FileSearch },
  { id: "revision_coach", label: "Revision Coach", desc: "Targets your weak topics", icon: RefreshCw },
];

interface ChatMsg {
  role: "user" | "assistant";
  content: string;
  provider?: string;
  flags?: string[];
}

export const TutorPage: React.FC = () => {
  const [mode, setMode] = useState("concept");
  const [level, setLevel] = useState("intermediate");
  const [topic, setTopic] = useState("");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;
    const userText = input.trim();
    setInput("");
    const nextHistory = [...messages, { role: "user" as const, content: userText }];
    setMessages(nextHistory);
    setLoading(true);
    try {
      const res = await apiRequest("/tutor/chat", {
        method: "POST",
        body: JSON.stringify({
          mode,
          message: userText,
          level,
          topic: topic || undefined,
          history: nextHistory.slice(-4).map((m) => ({ role: m.role, content: m.content })),
        }),
      });
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: res.reply, provider: res.provider, flags: res.guardrail_flags },
      ]);
    } catch (err: any) {
      setMessages((prev) => [...prev, { role: "assistant", content: `Error: ${err.message}` }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Specialized AI Tutor</h1>
        <p className="text-sm text-slate-500">
          Choose a pedagogical mode tailored to your learning goal. Protected by Responsible AI guardrails.
        </p>
      </div>

      {/* Mode Selector */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {MODES.map((m) => {
          const Icon = m.icon;
          const active = mode === m.id;
          return (
            <motion.button
              key={m.id}
              whileHover={{ y: -2, scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setMode(m.id)}
              className={`text-left rounded-2xl border p-3 transition-colors ${
                active
                  ? "border-brand-600 bg-brand-50/70 dark:bg-brand-900/30 shadow-sm"
                  : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300"
              }`}
            >
              <Icon className={`h-4 w-4 mb-2 ${active ? "text-brand-600" : "text-slate-400"}`} />
              <div className="text-xs font-semibold">{m.label}</div>
              <div className="text-[11px] text-slate-500 line-clamp-2 mt-0.5">{m.desc}</div>
            </motion.button>
          );
        })}
      </div>

      <Card className="p-4 md:p-6 flex flex-col h-[540px]">
        <div className="flex flex-wrap items-center gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
          <input
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Optional topic focus (e.g., Backpropagation)"
            className="flex-1 min-w-[200px] rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-1.5 text-sm"
          />
          <select
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm"
          >
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="university">University</option>
          </select>
        </div>

        <div className="flex-1 overflow-y-auto py-4 space-y-4">
          {messages.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 text-sm px-4">
              <TutorAvatarIllustration className="h-20 w-20 mb-2" />
              <p className="font-medium text-slate-600 dark:text-slate-300">
                Active Mode: {MODES.find((m) => m.id === mode)?.label}
              </p>
              <p className="text-xs mt-1 max-w-md">
                Ask a question, paste code to debug, or request active-recall practice.
              </p>
            </div>
          )}
          {messages.map((m, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm ${
                  m.role === "user"
                    ? "bg-brand-600 text-white whitespace-pre-wrap"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                }`}
              >
                {m.role === "user" ? m.content : <Markdown content={m.content} />}
                {m.role === "assistant" && (m.provider || (m.flags && m.flags.length > 0)) && (
                  <div className="mt-2 pt-2 border-t border-slate-200/50 dark:border-slate-700/50 flex flex-wrap items-center gap-2 text-[10px] text-slate-500">
                    {m.provider && <span>Provider: {m.provider}</span>}
                    {m.flags?.map((f) => (
                      <span key={f} className="inline-flex items-center gap-1 rounded bg-amber-100 dark:bg-amber-900/40 px-1.5 py-0.5 text-amber-800 dark:text-amber-200">
                        <ShieldAlert className="h-2.5 w-2.5" /> {f}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          ))}
          {loading && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-start">
              <div className="rounded-2xl bg-slate-100 dark:bg-slate-800 px-4 py-3 flex items-center gap-1.5">
                {[0, 1, 2].map((dot) => (
                  <motion.span
                    key={dot}
                    animate={{ y: [0, -4, 0] }}
                    transition={{ duration: 0.6, repeat: Infinity, delay: dot * 0.15 }}
                    className="h-2 w-2 rounded-full bg-brand-500"
                  />
                ))}
              </div>
            </motion.div>
          )}
        </div>

        <form onSubmit={sendMessage} className="pt-3 border-t border-slate-100 dark:border-slate-800 flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask your tutor..."
            className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
          <Button type="submit" disabled={loading}>
            <Send className="h-4 w-4" /> {loading ? "Thinking..." : "Send"}
          </Button>
        </form>
      </Card>
    </div>
  );
};

