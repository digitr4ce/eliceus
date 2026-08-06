import { useMemo, useState } from "react"
import { ExternalLink, History, Loader2, Play, Trash2 } from "lucide-react"

import { useCypherQueryMutation } from "@/api/knowledge"
import { AppError } from "@/api/errors"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { ErrorBanner } from "@/components/ui/error-banner"
import { EmptyState } from "@/components/ui/empty-state"
import {
  AGE_DOCS_URL,
  CYPHER_DOCS_URL,
  CYPHER_EXAMPLES,
  CYPHER_HISTORY_MAX,
  CYPHER_HISTORY_STORAGE_KEY,
} from "./constants"
import type { GraphExport } from "@/types"

// TODO: Separate this is components and constants

const CHIP_CLASS =
  "rounded-md border border-border bg-background px-2 py-1 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"

const LINK_CLASS =
  "inline-flex items-center gap-1 text-[11px] text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"

function loadHistory(): string[] {
  try {
    const raw = window.localStorage.getItem(CYPHER_HISTORY_STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    return Array.isArray(parsed)
      ? parsed.filter((q): q is string => typeof q === "string")
      : []
  } catch {
    return []
  }
}

function addToHistory(query: string, history: string[]): string[] {
  const next = [query, ...history.filter((h) => h !== query)].slice(0, CYPHER_HISTORY_MAX)
  try {
    window.localStorage.setItem(CYPHER_HISTORY_STORAGE_KEY, JSON.stringify(next))
  } catch {
    // TODO: We should not have blanked catches
    // ignore storage quota / availability errors
  }
  return next
}

function GraphPreview({ graph }: { graph: GraphExport }) {
  if (graph.nodes.length === 0 && graph.edges.length === 0) {
    return <EmptyState>No nodes or edges returned.</EmptyState>
  }
  return (
    <div className="space-y-2 text-xs">
      <p className="font-medium text-foreground">
        {graph.nodes.length} node{graph.nodes.length === 1 ? "" : "s"},{" "}
        {graph.edges.length} edge{graph.edges.length === 1 ? "" : "s"}
      </p>
      {graph.nodes.length > 0 && (
        <div className="space-y-1">
          {graph.nodes.slice(0, 8).map((n) => (
            <div key={n.id} className="flex items-baseline gap-2 text-muted-foreground">
              <span className="shrink-0 font-mono">{n.id}</span>
              <span className="truncate">{n.text ?? n.label}</span>
            </div>
          ))}
          {graph.nodes.length > 8 && <EmptyState>… {graph.nodes.length - 8} more</EmptyState>}
        </div>
      )}
      {graph.edges.length > 0 && (
        <div className="space-y-1">
          {graph.edges.slice(0, 8).map((e) => (
            <div key={e.id} className="flex items-baseline gap-2 text-muted-foreground">
              <span className="shrink-0 font-mono">{e.start_id}</span>
              <span className="min-w-0 truncate text-foreground/70">{e.label}</span>
              <span className="shrink-0 font-mono">{e.end_id}</span>
            </div>
          ))}
          {graph.edges.length > 8 && <EmptyState>… {graph.edges.length - 8} more</EmptyState>}
        </div>
      )}
    </div>
  )
}

function RowsPreview({ rows }: { rows: unknown[] }) {
  const text = useMemo(() => JSON.stringify(rows, null, 2), [rows])
  const truncated = text.length > 6000 ? `${text.slice(0, 6000)}\n…` : text
  return (
    <pre className="max-h-48 overflow-auto rounded-md bg-muted p-2 font-mono text-[11px] leading-relaxed text-foreground">
      {truncated}
    </pre>
  )
}

export function CypherQueryPanel({ onGraphResult }: { onGraphResult?: (graph: GraphExport | null) => void }) {
  const [query, setQuery] = useState("")
  const [history, setHistory] = useState<string[]>(() => loadHistory())
  const [submittedQuery, setSubmittedQuery] = useState<string | null>(null)
  const mutation = useCypherQueryMutation()

  const handleRun = () => {
    const trimmed = query.trim()
    if (!trimmed || mutation.isPending) return
    setSubmittedQuery(trimmed)
    setHistory((prev) => addToHistory(trimmed, prev))
    mutation.mutate(
      { query: trimmed },
      {
        onSuccess: (data) => onGraphResult?.(data.graph),
      },
    )
  }

  const errorMessage = useMemo(
    () => (mutation.error ? AppError.fromUnknown(mutation.error).message : null),
    [mutation.error],
  )

  const clearHistory = () => {
    setHistory([])
    try {
      window.localStorage.removeItem(CYPHER_HISTORY_STORAGE_KEY)
    } catch {
      // ignore storage availability errors
    }
  }

  return (
    <Card className="flex min-h-0 flex-col">
      <CardHeader>
        <CardTitle>Cypher Query</CardTitle>
        <CardDescription>Run Cypher against the knowledge graph (Apache AGE).</CardDescription>
      </CardHeader>
      <CardContent className="flex min-h-0 flex-1 flex-col overflow-auto">
        <div className="grid min-h-0 flex-1 gap-3 grid-cols-[minmax(0,1fr)_250px]">
          <div className="flex min-h-0 min-w-0 flex-col gap-3">
            <form onSubmit={(e) => { e.preventDefault(); handleRun() }} className="space-y-2">
              <Textarea
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="MATCH (n) RETURN n LIMIT 20"
                className="min-h-14 font-mono text-xs"
                disabled={mutation.isPending}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) handleRun()
                }}
              />
              <div className="flex items-center justify-between gap-2">
                <Button type="submit" size="sm" disabled={mutation.isPending || !query.trim()}>
                  {mutation.isPending ? <Loader2 className="animate-spin" /> : <Play />}
                  Run
                </Button>
                {submittedQuery && (
                  <span className="truncate text-xs text-muted-foreground" title={submittedQuery}>
                    Last run: {submittedQuery}
                  </span>
                )}
              </div>
            </form>

            {history.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <History className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                {history.map((h) => (
                  <button key={h} type="button" className={CHIP_CLASS} onClick={() => setQuery(h)}>
                    {h}
                  </button>
                ))}
                <Button
                  variant="ghost"
                  size="icon-xs"
                  className="text-muted-foreground"
                  onClick={clearHistory}
                  title="Clear history"
                >
                  <Trash2 />
                </Button>
              </div>
            )}

            {errorMessage && <ErrorBanner message={errorMessage} />}

            {mutation.data && !errorMessage && (
              <div className="rounded-md border bg-slate-50/50 p-2">
                {mutation.data.graph ? (
                  <GraphPreview graph={mutation.data.graph} />
                ) : mutation.data.rows.length > 0 ? (
                  <RowsPreview rows={mutation.data.rows} />
                ) : (
                  <EmptyState>No results.</EmptyState>
                )}
              </div>
            )}
          </div>

          <div className="flex min-w-0 flex-col gap-2 rounded-md border bg-slate-50/50 p-2">
            <div className="flex flex-col gap-1.5">
              <p className="text-xs font-semibold text-foreground">Examples</p>
              <div className="flex flex-col gap-1">
                <a href={CYPHER_DOCS_URL} target="_blank" rel="noreferrer" className={LINK_CLASS}>
                  Cypher docs
                  <ExternalLink className="h-3 w-3" />
                </a>
                <a href={AGE_DOCS_URL} target="_blank" rel="noreferrer" className={LINK_CLASS}>
                  Apache AGE docs
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              {CYPHER_EXAMPLES.map((ex) => (
                <button
                  key={ex.query}
                  type="button"
                  className="rounded-md border border-border bg-background px-2 py-1.5 text-left transition-colors hover:bg-muted"
                  title={ex.description}
                  onClick={() => setQuery(ex.query)}
                >
                  <span className="block break-words font-mono text-[11px] leading-snug text-foreground">
                    {ex.query}
                  </span>
                  <span className="block text-[10px] text-muted-foreground">{ex.description}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
