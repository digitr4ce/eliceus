import { useState, type RefObject } from "react"

import { DocumentViewer } from "@/components/dashboard/DocumentViewer/DocumentViewer"
import { AIExtractionsPanel } from "@/components/dashboard/AIExtractionsPanel/AIExtractionsPanel"
import { Collapsible, CollapsibleContent } from "@/components/ui/collapsible"
import type { Annotation, DocumentPart, DocumentWithParts, Entity, Event, ExtractionResult, ExtractionSaveSummary, SidebarNavigationHandler } from "@/types"
import { PanelHeader } from "./PanelHeader"

// TODO: Find a way to split this / compose this. Probably state management.
type AnnotateViewProps = {
  document: DocumentWithParts | null
  selectedPartId: number | null
  onSelectPart: (partId: number) => void
  selectionRef: RefObject<HTMLDivElement | null>
  onSelectionChange: () => void
  onDocumentUpdated: (updatedDoc: DocumentWithParts) => void
  prompt: string
  onPromptChange: (value: string) => void
  isLoading: boolean
  error: string | null
  results: ExtractionResult | null
  textareaRef: React.RefObject<HTMLTextAreaElement | null>
  onRunExtraction: () => void
  onSaveExtraction?: () => void
  isSavingExtraction?: boolean
  saveSummary?: ExtractionSaveSummary | null
  layoutMode: "stacked" | "sidebyside"
  debugMode: boolean
  onDebugToggle: (enabled: boolean) => void
  streamText: string
  isStreaming: boolean
  streamError: string | null
  streamResults: ExtractionResult | null
  annotations: Annotation[]
  entityTypeColors: Record<string, string> | null
  entityBorderColor: string | null
  eventBorderColor: string | null
  relationTypeColors: Record<string, string> | null
  relationBorderColor: string | null
  entities: Entity[]
  events: Event[]
  onAnnotationClick?: (annotation: Annotation) => void
  onAddPart: () => void
  onEditPart: (part: DocumentPart) => void
  highlightedSpanId: number | null
  onShowInSidebar: SidebarNavigationHandler
  onFindEntities?: (eventId: number) => void
  findingEntitiesEventId?: number | null
}

export function AnnotateView({
  document,
  selectedPartId,
  onSelectPart,
  selectionRef,
  onSelectionChange,
  onDocumentUpdated,
  prompt,
  onPromptChange,
  isLoading,
  error,
  results,
  textareaRef,
  onRunExtraction,
  onSaveExtraction,
  isSavingExtraction,
  saveSummary,
  layoutMode,
  debugMode,
  onDebugToggle,
  streamText,
  isStreaming,
  streamError,
  streamResults,
  annotations,
  entityTypeColors,
  entityBorderColor,
  eventBorderColor,
  relationTypeColors,
  relationBorderColor,
  entities,
  events,
  onAnnotationClick,
  onAddPart,
  onEditPart,
  highlightedSpanId,
  onShowInSidebar,
  onFindEntities,
  findingEntitiesEventId,
}: AnnotateViewProps) {
  const [manualOpen, setManualOpen] = useState(true)
  const [aiOpen, setAiOpen] = useState(true)

  const manualFlexClass = manualOpen ? "flex-1" : "flex-[0_0_auto]"
  const aiFlexClass = aiOpen ? "flex-1" : "flex-[0_0_auto]"

  const manualContent = (
    <CollapsibleContent className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="flex min-h-0 flex-1 flex-col p-3 pt-0">
        <DocumentViewer
          document={document}
          selectedPartId={selectedPartId}
          onSelectPart={onSelectPart}
          selectionRef={selectionRef}
          onSelectionChange={onSelectionChange}
          onDocumentUpdated={onDocumentUpdated}
          annotations={annotations}
          entityTypeColors={entityTypeColors}
          entityBorderColor={entityBorderColor}
          eventBorderColor={eventBorderColor}
          relationTypeColors={relationTypeColors}
          relationBorderColor={relationBorderColor}
          entities={entities}
          events={events}
          onAnnotationClick={onAnnotationClick}
          onAddPart={onAddPart}
          onEditPart={onEditPart}
          highlightedSpanId={highlightedSpanId}
          onShowInSidebar={onShowInSidebar}
        />
      </div>
    </CollapsibleContent>
  )

  const aiContent = (
    <CollapsibleContent className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="flex min-h-0 flex-1 flex-col p-3 pt-0">
<AIExtractionsPanel
           prompt={prompt}
           onPromptChange={onPromptChange}
           isLoading={isLoading}
           error={error}
           results={results}
           textareaRef={textareaRef}
           onRun={onRunExtraction}
           onSave={onSaveExtraction}
           isSaving={isSavingExtraction}
           saveSummary={saveSummary}
           debugMode={debugMode}
           onDebugToggle={onDebugToggle}
           streamText={streamText}
           isStreaming={isStreaming}
           streamError={streamError}
           streamResults={streamResults}
           onFindEntities={onFindEntities}
           findingEntitiesEventId={findingEntitiesEventId}
         />
      </div>
    </CollapsibleContent>
  )

  if (layoutMode === "stacked") {
    return (
      <div className="flex h-full w-full flex-col">
        <Collapsible open={manualOpen} onOpenChange={setManualOpen} className={`flex min-h-0 flex-col ${manualFlexClass}`}>
          <PanelHeader title="Manual Annotation" isOpen={manualOpen} onToggle={() => setManualOpen((o) => !o)} />
          {manualContent}
        </Collapsible>
        <div className="shrink-0 border-b" />
        <Collapsible open={aiOpen} onOpenChange={setAiOpen} className={`flex min-h-0 flex-col ${aiFlexClass}`}>
          <PanelHeader title="AI Extractions" isOpen={aiOpen} onToggle={() => setAiOpen((o) => !o)} />
          {aiContent}
        </Collapsible>
      </div>
    )
  }

  return (
    <div className="flex h-full w-full gap-3">
      <Collapsible open={manualOpen} onOpenChange={setManualOpen} className={`flex min-h-0 flex-col ${manualFlexClass}`}>
        <PanelHeader title="Manual Annotation" isOpen={manualOpen} onToggle={() => setManualOpen((o) => !o)} />
        {manualContent}
      </Collapsible>
      <Collapsible open={aiOpen} onOpenChange={setAiOpen} className={`flex min-h-0 flex-col ${aiFlexClass}`}>
        <PanelHeader title="AI Extractions" isOpen={aiOpen} onToggle={() => setAiOpen((o) => !o)} />
        {aiContent}
      </Collapsible>
    </div>
  )
}