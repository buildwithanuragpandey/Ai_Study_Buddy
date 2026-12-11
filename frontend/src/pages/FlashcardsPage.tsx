import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { Layers, RotateCw } from "lucide-react";
import { apiRequest } from "@/lib/api";
import { Button, Card } from "@/components/ui/Card";

export const FlashcardsPage: React.FC = () => {
  const qc = useQueryClient();
  const [topic, setTopic] = useState("");
  const [flipped, setFlipped] = useState<Record<string, boolean>>({});

  const { data: cards = [] } = useQuery<any[]>({
    queryKey: ["flashcards"],
    queryFn: () => apiRequest("/flashcards"),
  });

  const genMutation = useMutation({
    mutationFn: () =>
      apiRequest("/flashcards/generate", {
        method: "POST",
        body: JSON.stringify({ topic, count: 5 }),
      }),
    onSuccess: () => {
      setTopic("");
      qc.invalidateQueries({ queryKey: ["flashcards"] });
    },
  });

  const reviewMutation = useMutation({
    mutationFn: ({ id, quality }: { id: string; quality: number }) =>
      apiRequest(`/flashcards/${id}/review`, {
        method: "POST",
        body: JSON.stringify({ quality }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["flashcards"] }),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Active-Recall Flashcards</h1>
        <p className="text-sm text-slate-500">
          SM-2 spaced repetition flashcards. Rate your recall quality to schedule your next review.
        </p>
      </div>

      <Card className="p-5 flex flex-col sm:flex-row gap-3">
        <input
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="Topic to generate 5 flashcards (e.g., Neural Networks)"
          className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
        />
        <Button onClick={() => genMutation.mutate()} disabled={!topic.trim() || genMutation.isPending}>
          <Layers className="h-4 w-4" /> {genMutation.isPending ? "Creating..." : "Generate Flashcards"}
        </Button>
      </Card>

      {cards.length === 0 ? (
        <Card className="p-8 text-center text-sm text-slate-500">
          No flashcards yet. Generate a deck above to start active recall!
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {cards.map((c) => {
            const isFlipped = !!flipped[c.id];
            return (
              <Card key={c.id} className="p-5 flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                    <span className="font-semibold text-brand-600">{c.topic}</span>
                    <span>Interval: {c.interval_days}d</span>
                  </div>
                  <div
                    onClick={() => setFlipped((p) => ({ ...p, [c.id]: !p[c.id] }))}
                    className="cursor-pointer rounded-xl bg-slate-50 dark:bg-[#1C2138] p-4 min-h-[110px] flex items-center justify-center text-center text-sm font-medium overflow-hidden"
                  >
                    <AnimatePresence mode="wait">
                      <motion.span
                        key={isFlipped ? "back" : "front"}
                        initial={{ opacity: 0, rotateX: 18 }}
                        animate={{ opacity: 1, rotateX: 0 }}
                        exit={{ opacity: 0, rotateX: -18 }}
                        transition={{ duration: 0.18 }}
                      >
                        {isFlipped ? c.back : c.front}
                      </motion.span>
                    </AnimatePresence>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <Button
                    variant="ghost"
                    className="text-xs px-2.5 py-1.5"
                    onClick={() => setFlipped((p) => ({ ...p, [c.id]: !p[c.id] }))}
                  >
                    <RotateCw className="h-3.5 w-3.5" /> {isFlipped ? "Show Front" : "Flip"}
                  </Button>
                  <div className="flex gap-1">
                    {[
                      { q: 1, label: "Hard" },
                      { q: 3, label: "Good" },
                      { q: 5, label: "Easy" },
                    ].map((btn) => (
                      <Button
                        key={btn.q}
                        variant="secondary"
                        className="text-xs px-2.5 py-1"
                        onClick={() => reviewMutation.mutate({ id: c.id, quality: btn.q })}
                      >
                        {btn.label}
                      </Button>
                    ))}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

