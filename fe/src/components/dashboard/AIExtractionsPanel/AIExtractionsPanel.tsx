import { Loader2, Play, CheckCircle2, Bug } from "lucide-react"

import { Button } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"
import { ErrorBanner } from "@/components/ui/error-banner"
import { Textarea } from "@/components/ui/textarea"
import type { ExtractionResult } from "@/types"
import { LLMStreamDebugPanel } from "@/components/dashboard/LLMStreamDebugPanel/LLMStreamDebugPanel"
import { ResultsSection } from "./ResultsSection"

type AIExtractionsPanelProps = {
  prompt: string
  onPromptChange: (value: string) => void
  isLoading: boolean
  error: string | null
  results: ExtractionResult | null
  textareaRef: React.RefObject<HTMLTextAreaElement | null>
  onRun: () => void
  debugMode: boolean
  onDebugToggle: (enabled: boolean) => void
  streamText?: string
  isStreaming?: boolean
  streamError?: string | null
  streamResults?: ExtractionResult | null
}

export function AIExtractionsPanel({
  prompt,
  onPromptChange,
  isLoading,
  error,
  results,
  textareaRef,
  onRun,
  debugMode,
  onDebugToggle,
  streamText,
  isStreaming,
  streamError,
  streamResults,
}: AIExtractionsPanelProps) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 flex flex-col min-h-0">
        <Textarea
          ref={textareaRef}
          value={prompt}
          onChange={(e) => onPromptChange(e.target.value)}
          placeholder="Compose your extraction prompt...

Available tokens:
{{entity_types}} - Insert configured entity types
{{event_types}} - Insert configured event types
{{instructions}} - Insert custom instructions
{{document}} - Insert document text"
           className="h-full w-full resize-none font-mono text-xs focus-visible:ring-0 "
        />

        <div className="mt-2 flex items-center justify-between">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onDebugToggle(!debugMode)}
          >
            <Bug className="mr-1 h-3 w-3" />
            {debugMode ? "Debug On" : "Debug Off"}
          </Button>

          <Button
            size="sm"
            onClick={onRun}
            disabled={isLoading || !prompt.trim()}
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                Running...
              </>
            ) : (
              <>
                <Play className="mr-1 h-3 w-3" />
                Run Extraction
              </>
            )}
          </Button>
        </div>

        {error && <ErrorBanner message={error} className="mt-3" />}

        {debugMode && (
          <div className="mt-3">
            <LLMStreamDebugPanel
              streamText={streamText ?? ""}
              isStreaming={isStreaming ?? false}
              streamError={streamError ?? null}
              streamResults={streamResults ?? null}
            />
          </div>
        )}

        {!debugMode && results && (
          <div className="mt-3 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-medium text-green-600">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Extraction complete
            </div>

            <ResultsSection
              title="Entities"
              count={results.entities.length}
            >
              {results.entities.length === 0 ? (
                <EmptyState>No entities extracted.</EmptyState>
              ) : (
                results.entities.map((entity, i) => (
                  <div key={i} className="rounded-md border bg-card p-2 text-xs">
                    <div className="font-medium">{entity.label}</div>
                    <div className="mt-0.5 text-muted-foreground">
                      {entity.type} [{entity.start_offset}-{entity.end_offset}]
                    </div>
                  </div>
                ))
              )}
            </ResultsSection>

            <ResultsSection
              title="Events"
              count={results.events.length}
            >
              {results.events.length === 0 ? (
                <EmptyState>No events extracted.</EmptyState>
              ) : (
                results.events.map((event, i) => (
                  <div key={i} className="rounded-md border bg-card p-2 text-xs">
                    <div className="font-medium">{event.label}</div>
                    <div className="mt-0.5 text-muted-foreground">
                      {event.type} [{event.start_offset}-{event.end_offset}]
                    </div>
                  </div>
                ))
              )}
            </ResultsSection>

            <ResultsSection
              title="Relations"
              count={results.relations.length}
            >
              {results.relations.length === 0 ? (
                <EmptyState>No relations extracted.</EmptyState>
              ) : (
                results.relations.map((rel, i) => (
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
    </div>
  )
}