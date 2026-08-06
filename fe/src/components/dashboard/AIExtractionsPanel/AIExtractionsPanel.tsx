import { Loader2, Play, CheckCircle2, Bug, Save, AlertCircle } from "lucide-react"

import { Button } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"
import { ErrorBanner } from "@/components/ui/error-banner"
import { Textarea } from "@/components/ui/textarea"
import type { ExtractionResult, ExtractionSaveSummary } from "@/types"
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
  onSave?: () => void
  isSaving?: boolean
  saveSummary?: ExtractionSaveSummary | null
  onFindEntities?: (eventId: number) => void
  findingEntitiesEventId?: number | null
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
  onSave,
  isSaving,
  saveSummary,
  onFindEntities,
  findingEntitiesEventId,
}: AIExtractionsPanelProps) {
  const displayResults = debugMode ? streamResults : results
  const isRunning = debugMode ? isStreaming : isLoading

  const saveButtonLabel = () => {
    if (!displayResults) return "Save Results"
    const parts = [
      displayResults.entities.length && `${displayResults.entities.length} entities`,
      displayResults.events.length && `${displayResults.events.length} events`,
      displayResults.relations.length && `${displayResults.relations.length} relations`,
    ].filter(Boolean)
    return parts.length ? `Save ${parts.join(", ")}` : "Save Results"
  }
  return (
    <div className="flex h-full flex-col">
      {/* TODO: Extract the divs around here */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <div className="flex-1 min-h-0 overflow-y-auto p-3 pt-0 space-y-3">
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
             className="w-full resize-none font-mono text-xs focus-visible:ring-0 min-h-[200px]"
          />

          <div className="flex items-center justify-between">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onDebugToggle(!debugMode)}
          >
            <Bug className="mr-1 h-3 w-3" />
            {debugMode ? "Debug On" : "Debug Off"}
          </Button>

          <div className="flex gap-2">
            {displayResults && onSave && (
              <Button
                size="sm"
                variant="secondary"
                onClick={onSave}
                disabled={isSaving || isRunning}
              >
                {isSaving ? (
                  <>
                    <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="mr-1 h-3 w-3" />
                    {saveButtonLabel()}
                  </>
                )}
              </Button>
            )}

            <Button
              size="sm"
              onClick={onRun}
              disabled={isRunning || !prompt.trim()}
            >
              {isRunning ? (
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
        </div>

        {saveSummary && (
          <div className="mt-3 rounded-md border bg-muted/50 p-2.5 text-xs space-y-1">
            <div className="flex items-center gap-1.5 font-medium text-green-600">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Saved to database
            </div>
             <div className="text-muted-foreground">
               {saveSummary.entities_created} entities, {saveSummary.events_created} events, {saveSummary.relations_created} relations
             </div>
             {saveSummary.events_skipped.length > 0 && (
               <div className="flex items-start gap-1.5 text-amber-600">
                 <AlertCircle className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                 <span className="flex-1">
                   {saveSummary.events_skipped.length} event{saveSummary.events_skipped.length > 1 ? "s" : ""} saved without entity overlap: {saveSummary.events_skipped.map(e => e.label).join(", ")}
                 </span>
                 {onFindEntities && saveSummary.events_skipped.length > 0 && (
                   <Button
                     size="sm"
                     variant="outline"
                     className="h-5 text-xs"
                     disabled={findingEntitiesEventId !== null || !saveSummary.events_skipped.some(e => e.event_id)}
                     onClick={() => {
                       const [first] = saveSummary.events_skipped
                       if (first) onFindEntities(first.event_id)
                     }}
                   >
                      {findingEntitiesEventId ? <Loader2 className="mr-1 h-3 w-3 animate-spin" /> : "Find entities"}
                   </Button>
                 )}
               </div>
             )}
           </div>
         )}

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
                results.events.map((event, i) => {
                  const skippedInfo = saveSummary?.events_skipped.find(e => e.label === event.label)
                  const withoutEntity = !!skippedInfo
                  return (
                    <div key={i} className={`rounded-md border p-2 text-xs ${withoutEntity ? "border-amber-300 bg-amber-50/50" : "bg-card"}`}>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <span className="font-medium">{event.label}</span>
                          {withoutEntity && <AlertCircle className="h-3 w-3 text-amber-500" />}
                        </div>
                        {skippedInfo && onFindEntities && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-5 text-xs"
                            disabled={findingEntitiesEventId === skippedInfo.event_id}
                            onClick={() => onFindEntities(skippedInfo.event_id)}
                          >
                            {findingEntitiesEventId === skippedInfo.event_id ? <Loader2 className="mr-1 h-3 w-3 animate-spin" /> : "Find entities"}
                          </Button>
                        )}
                      </div>
                      <div className="mt-0.5 text-muted-foreground">
                        {event.type} [{event.start_offset}-{event.end_offset}]
                        {withoutEntity && " — saved without entity overlap"}
                      </div>
                    </div>
                  )
                })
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
    </div>
  )
}