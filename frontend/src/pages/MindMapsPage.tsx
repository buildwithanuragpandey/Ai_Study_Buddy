import React, { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Copy, Network, ZoomIn, ZoomOut } from "lucide-react";
import { apiRequest } from "@/lib/api";
import { Button, Card } from "@/components/ui/Card";

export const MindMapsPage: React.FC = () => {
  const [topic, setTopic] = useState("");
  const [data, setData] = useState<any>(null);
  const [copied, setCopied] = useState(false);
  const [zoom, setZoom] = useState(1);

  const genMutation = useMutation({
    mutationFn: () =>
      apiRequest("/tutor/mindmap", {
        method: "POST",
        body: JSON.stringify({ topic }),
      }),
    onSuccess: (res) => setData(res),
  });

  const nodes: string[] = data?.nodes || [];
  const edges: { from: string; to: string }[] = data?.edges || [];

  // Build simple BFS levels for clean SVG layout
  const levels: string[][] = [];
  if (nodes.length > 0) {
    const targets = new Set(edges.map((e) => e.to));
    const roots = nodes.filter((n) => !targets.has(n));
    const startNodes = roots.length > 0 ? roots : [nodes[0]];
    const visited = new Set<string>(startNodes);
    levels.push(startNodes);
    let current = startNodes;
    while (current.length > 0 && levels.length < 5) {
      const next: string[] = [];
      for (const src of current) {
        for (const e of edges) {
          if (e.from === src && !visited.has(e.to)) {
            visited.add(e.to);
            next.push(e.to);
          }
        }
      }
      if (next.length > 0) levels.push(next);
      current = next;
    }
    const remaining = nodes.filter((n) => !visited.has(n));
    if (remaining.length > 0) levels.push(remaining);
  }

  const posMap: Record<string, { x: number; y: number }> = {};
  const colWidth = 220;
  const svgWidth = Math.max(680, levels.length * colWidth + 80);
  const maxRows = Math.max(1, ...levels.map((l) => l.length));
  const svgHeight = Math.max(320, maxRows * 74 + 60);

  levels.forEach((col, cIdx) => {
    const x = 110 + cIdx * colWidth;
    const step = svgHeight / (col.length + 1);
    col.forEach((node, rIdx) => {
      posMap[node] = { x, y: (rIdx + 1) * step };
    });
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">AI Mind Map Generator</h1>
        <p className="text-sm text-slate-500">
          Visualize concept hierarchies and relationships, with exportable Graphviz DOT source.
        </p>
      </div>

      <Card className="p-5 flex flex-col sm:flex-row gap-3">
        <input
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="Enter a complex topic (e.g., Photosynthesis, Transformers)"
          className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
        />
        <Button onClick={() => genMutation.mutate()} disabled={!topic.trim() || genMutation.isPending}>
          <Network className="h-4 w-4" /> {genMutation.isPending ? "Mapping..." : "Generate Mind Map"}
        </Button>
      </Card>

      {data && (
        <div className="space-y-6">
          <Card className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Visual Mind Map ({nodes.length} concepts)</h2>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.15).toFixed(2))))}
                  className="rounded-lg p-1.5 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-[#1C2138]"
                  aria-label="Zoom out"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <span className="text-xs text-slate-500 w-10 text-center">{Math.round(zoom * 100)}%</span>
                <button
                  onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.15).toFixed(2))))}
                  className="rounded-lg p-1.5 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-[#1C2138]"
                  aria-label="Zoom in"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            {nodes.length > 0 ? (
              <div className="overflow-x-auto rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B0D18]/60 p-2">
                <svg width={svgWidth * zoom} height={svgHeight * zoom} viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="mx-auto">
                  {edges.map((e, i) => {
                    const p1 = posMap[e.from];
                    const p2 = posMap[e.to];
                    if (!p1 || !p2) return null;
                    return (
                      <line
                        key={i}
                        x1={p1.x}
                        y1={p1.y}
                        x2={p2.x}
                        y2={p2.y}
                        stroke="#6366f1"
                        strokeOpacity={0.45}
                        strokeWidth={2}
                      />
                    );
                  })}
                  {nodes.map((n) => {
                    const p = posMap[n];
                    if (!p) return null;
                    const label = n.length > 22 ? n.slice(0, 20) + "…" : n;
                    return (
                      <g key={n} transform={`translate(${p.x}, ${p.y})`}>
                        <rect
                          x={-84}
                          y={-18}
                          width={168}
                          height={36}
                          rx={10}
                          className="fill-white dark:fill-slate-900 stroke-brand-500"
                          strokeWidth={1.5}
                        />
                        <text
                          textAnchor="middle"
                          dominantBaseline="central"
                          className="fill-slate-800 dark:fill-slate-100 text-[11px] font-medium"
                        >
                          {label}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            ) : (
              <p className="text-xs text-slate-500">No graph edges could be parsed from the DOT output.</p>
            )}
          </Card>

          <Card className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Graphviz DOT Specification</h2>
              <Button
                variant="secondary"
                className="text-xs py-1 px-2.5"
                onClick={() => {
                  navigator.clipboard.writeText(data.dot_code || "");
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
              >
                <Copy className="h-3.5 w-3.5" /> {copied ? "Copied!" : "Copy DOT"}
              </Button>
            </div>
            <pre className="rounded-xl bg-slate-900 text-slate-100 p-4 text-xs overflow-x-auto">{data.dot_code}</pre>
          </Card>
        </div>
      )}
    </div>
  );
};
