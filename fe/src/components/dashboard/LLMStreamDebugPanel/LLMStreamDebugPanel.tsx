import { Loader2, CheckCircle2, AlertCircle, Terminal } from "lucide-react"

import { EmptyState } from "@/components/ui/empty-state"
import { ErrorBanner } from "@/components/ui/error-banner"
import { TextPreview } from "@/components/ui/text-preview"
import { LegendBadge } from "@/components/ui/legend-badge"
import type { ExtractionResult } from "@/types"
import { ResultsSection } from "@/components/dashboard/AIExtractionsPanel/ResultsSection"

type LLMStreamDebugPanelProps = {
  streamText: string
  isStreaming: boolean
  streamError: string | null
  streamResults: ExtractionResult | null
}

// TODO: Tailwind bloat

export function LLMStreamDebugPanel({
  streamText,
  isStreaming,
  streamError,
  streamResults,
}: LLMStreamDebugPanelProps) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        {isStreaming && (
          <LegendBadge dotColor="#f59e0b" dotBorderColor="#d97706">
            <Loader2 className="mr-0.5 h-3 w-3 animate-spin" />
            Streaming...
          </LegendBadge>
        )}
        {!isStreaming && streamResults && !streamError && (
          <LegendBadge dotColor="#22c55e" dotBorderColor="#16a34a">
            <CheckCircle2 className="mr-0.5 h-3 w-3" />
            Complete
          </LegendBadge>
        )}
        {!isStreaming && streamError && (
          <LegendBadge dotColor="#ef4444" dotBorderColor="#dc2626">
            <AlertCircle className="mr-0.5 h-3 w-3" />
            Error
          </LegendBadge>
        )}
        {!isStreaming && !streamResults && !streamError && !streamText && (
          <TextPreview>
            Run extraction with debug mode enabled to see the live LLM stream here.
          </TextPreview>
        )}
      </div>

      {(streamText || isStreaming) && (
        <div className="rounded-md border bg-muted">
          <div className="flex items-center gap-1.5 border-b px-3 py-1.5">
            <Terminal className="h-3 w-3 text-muted-foreground" />
            <span className="text-xs font-medium text-muted-foreground">Raw LLM Stream</span>
          </div>
          <pre className="max-h-64 overflow-auto whitespace-pre-wrap p-3 font-mono text-xs text-muted-foreground">
            {streamText}
            {isStreaming && (
              <span className="inline-block h-3.5 w-0.5 animate-pulse bg-muted-foreground ml-0.5" />
            )}
          </pre>
        </div>
      )}

      {streamError && <ErrorBanner message={streamError} />}

      {streamResults && (
        <div className="space-y-2">
          <ResultsSection title="Entities" count={streamResults.entities.length}>
            {streamResults.entities.length === 0 ? (
              <EmptyState>No entities extracted.</EmptyState>
            ) : (
              streamResults.entities.map((entity, i) => (
                <div key={i} className="rounded-md border bg-card p-2 text-xs">
                  <div className="font-medium">{entity.label}</div>
                  <div className="mt-0.5 text-muted-foreground">
                    {entity.type} [{entity.start_offset}-{entity.end_offset}]
                  </div>
                </div>
              ))
            )}
          </ResultsSection>

          <ResultsSection title="Events" count={streamResults.events.length}>
            {streamResults.events.length === 0 ? (
              <EmptyState>No events extracted.</EmptyState>
            ) : (
              streamResults.events.map((event, i) => (
                <div key={i} className="rounded-md border bg-card p-2 text-xs">
                  <div className="font-medium">{event.label}</div>
                  <div className="mt-0.5 text-muted-foreground">
                    {event.type} [{event.start_offset}-{event.end_offset}]
                  </div>
                </div>
              ))
            )}
          </ResultsSection>

          <ResultsSection title="Relations" count={streamResults.relations.length}>
            {streamResults.relations.length === 0 ? (
              <EmptyState>No relations extracted.</EmptyState>
            ) : (
              streamResults.relations.map((rel, i) => (
                <div key={i} className="rounded-md border bg-card p-2 text-xs">
                  <div className="font-medium">
                    {rel.source} → {rel.target}
                  </div>
                  <div className="mt-0.5 text-muted-foreground">{rel.relation}</div>
                </div>
              ))
            )}
          </ResultsSection>
        </div>
      )}
    </div>
  )
}
