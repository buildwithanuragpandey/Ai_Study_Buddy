import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FileText, Send, ShieldAlert, Trash2, Upload } from "lucide-react";
import { apiRequest } from "@/lib/api";
import { Button, Card } from "@/components/ui/Card";
import { Markdown } from "@/components/ui/Markdown";

export const MaterialsPage: React.FC = () => {
  const qc = useQueryClient();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [ragResult, setRagResult] = useState<any>(null);
  const [summaryText, setSummaryText] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const { data: docs = [] } = useQuery<any[]>({
    queryKey: ["documents"],
    queryFn: () => apiRequest("/documents"),
  });

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const fd = new FormData();
      fd.append("file", file);
      return apiRequest("/documents/upload", { method: "POST", body: fd });
    },
    onSuccess: () => {
      setUploadError(null);
      qc.invalidateQueries({ queryKey: ["documents"] });
    },
    onError: (err: any) => setUploadError(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiRequest(`/documents/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["documents"] }),
  });

  const chatMutation = useMutation({
    mutationFn: () =>
      apiRequest("/documents/chat", {
        method: "POST",
        body: JSON.stringify({
          query,
          document_ids: selectedIds.length ? selectedIds : undefined,
        }),
      }),
    onSuccess: (data) => setRagResult(data),
  });

  const summarizeMutation = useMutation({
    mutationFn: (id: string) => apiRequest(`/documents/${id}/summarize`, { method: "POST" }),
    onSuccess: (data) => setSummaryText(data.summary),
  });

  const toggleDoc = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Study Materials & Grounded RAG</h1>
          <p className="text-sm text-slate-500">
            Upload PDFs or notes. Documents are chunked, scanned for prompt injection, and cited by page.
          </p>
        </div>
        <label className="cursor-pointer inline-flex items-center gap-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white px-4 py-2 text-sm font-medium">
          <Upload className="h-4 w-4" />
          {uploadMutation.isPending ? "Processing..." : "Upload PDF / TXT"}
          <input
            type="file"
            accept=".pdf,.txt,.md"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) uploadMutation.mutate(file);
            }}
          />
        </label>
      </div>

      {uploadError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 dark:bg-rose-950/30 p-3 text-xs text-rose-700 dark:text-rose-300">
          {uploadError}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="p-5 space-y-3">
          <h2 className="text-sm font-semibold">Your Document Library ({docs.length})</h2>
          {docs.length === 0 ? (
            <p className="text-xs text-slate-500">Upload a PDF or markdown/text file to start querying.</p>
          ) : (
            <div className="space-y-2">
              {docs.map((d) => {
                const checked = selectedIds.includes(d.id);
                return (
                  <div
                    key={d.id}
                    className={`rounded-xl border p-3 text-xs space-y-2 ${
                      checked ? "border-brand-500 bg-brand-50/50 dark:bg-brand-900/20" : "border-slate-200 dark:border-slate-800"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <label className="flex items-center gap-2 font-medium cursor-pointer">
                        <input type="checkbox" checked={checked} onChange={() => toggleDoc(d.id)} />
                        <FileText className="h-3.5 w-3.5 text-brand-500 shrink-0" />
                        <span className="truncate max-w-[150px]">{d.filename}</span>
                      </label>
                      <button
                        onClick={() => deleteMutation.mutate(d.id)}
                        className="text-slate-400 hover:text-rose-500"
                        title="Delete"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span>{d.page_count}p · {d.chunk_count} chunks</span>
                      {d.injection_flagged && (
                        <span className="inline-flex items-center gap-1 text-amber-600 font-medium">
                          <ShieldAlert className="h-3 w-3" /> Sanitized
                        </span>
                      )}
                    </div>
                    <Button
                      variant="secondary"
                      className="w-full py-1 text-xs"
                      onClick={() => summarizeMutation.mutate(d.id)}
                    >
                      Summarize Document
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card className="p-5 lg:col-span-2 space-y-4">
          <h2 className="text-sm font-semibold">Ask Questions Across Selected Documents</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (query.trim()) chatMutation.mutate();
            }}
            className="flex gap-2"
          >
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ask a question grounded in your uploaded notes..."
              className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-4 py-2 text-sm"
            />
            <Button type="submit" disabled={chatMutation.isPending}>
              <Send className="h-4 w-4" /> {chatMutation.isPending ? "Searching..." : "Ask"}
            </Button>
          </form>

          {ragResult && (
            <div className="space-y-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 p-4 text-sm">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Provider: {ragResult.provider}</span>
                {ragResult.groundedness_score !== null && (
                  <span>Groundedness: {Math.round((ragResult.groundedness_score || 0) * 100)}%</span>
                )}
              </div>
              <Markdown content={ragResult.answer} />
              {ragResult.citations?.length > 0 && (
                <div className="pt-2 border-t border-slate-200 dark:border-slate-700 space-y-1.5">
                  <div className="text-xs font-semibold">Source Excerpts</div>
                  {ragResult.citations.map((c: any, idx: number) => (
                    <div key={idx} className="rounded-lg bg-white dark:bg-slate-900 p-2.5 text-xs border border-slate-200/70 dark:border-slate-700">
                      <div className="font-semibold text-brand-600">
                        {c.filename} — Page {c.page_number} (score {c.score})
                      </div>
                      <p className="text-slate-600 dark:text-slate-300 mt-1">{c.excerpt}...</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {summaryText && (
            <div className="rounded-xl border border-brand-200 dark:border-brand-800 bg-brand-50/40 dark:bg-brand-950/20 p-4 text-sm">
              <div className="text-xs font-semibold text-brand-700 dark:text-brand-300 mb-1">Document Summary</div>
              <Markdown content={summaryText} />
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

