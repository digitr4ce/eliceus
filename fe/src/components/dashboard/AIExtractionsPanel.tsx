import { Loader2, Play, AlertCircle, CheckCircle2, ChevronDown } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { EmptyState } from "@/components/ui/empty-state"
import { Separator } from "@/components/ui/separator"
import { Textarea } from "@/components/ui/textarea"
import type { ExtractionResult } from "@/hooks/useAIAnnotation"

type AIExtractionsPanelProps = {
  prompt: string
  onPromptChange: (value: string) => void
  isLoading: boolean
  error: string | null
  results: ExtractionResult | null
  textareaRef: React.RefObject<HTMLTextAreaElement | null>
  onRun: () => void
}

export function AIExtractionsPanel({
  prompt,
  onPromptChange,
  isLoading,
  error,
  results,
  textareaRef,
  onRun,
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
         className="h-full w-full resize-none font-mono text-xs focus-visible:ring-0 border-none"
        />

        <div className="mt-2 flex justify-end">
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

        {error && (
          <div className="mt-3 flex items-start gap-2 rounded-md border border-destructive/50 bg-destructive/10 p-3 text-xs text-destructive">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {results && (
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

function ResultsSection({
  title,
  count,
  children,
}: {
  title: string
  count: number
  children: React.ReactNode
}) {
  return (
    <Collapsible defaultOpen={count > 0}>
      <CollapsibleTrigger asChild>
        <Button variant="ghost" size="sm" className="w-full justify-between">
          <span className="flex items-center gap-1.5">
            {title}
            <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium">
              {count}
            </span>
          </span>
          <ChevronDown className="h-3 w-3 transition-transform data-[state=open]:rotate-180" />
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <Separator className="my-1" />
        <div className="space-y-1.5">{children}</div>
      </CollapsibleContent>
    </Collapsible>
  )
}
