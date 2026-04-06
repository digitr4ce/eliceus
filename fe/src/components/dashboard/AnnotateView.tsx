import { useState, type RefObject } from "react"

import { ChevronDown, ChevronRight } from "lucide-react"

import { DocumentViewer } from "@/components/dashboard/DocumentViewer"
import { AIExtractionsPanel } from "@/components/dashboard/AIExtractionsPanel"
import { Button } from "@/components/ui/button"
import { Collapsible, CollapsibleContent } from "@/components/ui/collapsible"
import type { Document } from "@/types"
import type { ExtractionResult } from "@/hooks/useAIAnnotation"

type AnnotateViewProps = {
  document: Document | null
  selectionRef: RefObject<HTMLDivElement | null>
  onSelectionChange: () => void
  onDocumentUpdated: (updatedDoc: Document) => void
  prompt: string
  onPromptChange: (value: string) => void
  isLoading: boolean
  error: string | null
  results: ExtractionResult | null
  textareaRef: React.RefObject<HTMLTextAreaElement | null>
  onRunExtraction: () => void
  layoutMode: "stacked" | "sidebyside"
}

function PanelHeader({
  title,
  isOpen,
  onToggle,
}: {
  title: string
  isOpen: boolean
  onToggle: () => void
}) {
  return (
    <Button
      variant="ghost"
      size="sm"
      className="w-full shrink-0 justify-between border-b px-3 py-2 hover:bg-muted/50"
      onClick={onToggle}
    >
      <span className="text-xs font-semibold">{title}</span>
      {isOpen ? (
        <ChevronDown className="h-3.5 w-3.5" />
      ) : (
        <ChevronRight className="h-3.5 w-3.5" />
      )}
    </Button>
  )
}

export function AnnotateView({
  document,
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
  layoutMode,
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
          selectionRef={selectionRef}
          onSelectionChange={onSelectionChange}
          onDocumentUpdated={onDocumentUpdated}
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
