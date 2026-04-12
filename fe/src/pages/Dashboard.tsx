import { useState, useCallback, useRef, useEffect } from "react"

import { ChevronDown, Columns2, Rows2 } from "lucide-react"

import { API_URL } from "@/api/config"
import {
  useDocumentEntitiesQuery,
  useDocumentEventsQuery,
  useDocumentSpansQuery,
  useDocumentsQuery,
  useModelRegistryQuery,
  useRegisterModelMutation,
  useUnregisterModelMutation,
  useLoadModelMutation,
  useUnloadModelMutation,
  exportDocument,
} from "@/api/knowledge"
import { GraphView } from "@/components/GraphView"
import { AnnotateView } from "@/components/dashboard/AnnotateView/AnnotateView"
import { EntityDialog } from "@/components/dashboard/EntityDialog"
import { EventDialog } from "@/components/dashboard/EventDialog/EventDialog"
import { LinkDialog } from "@/components/dashboard/LinkDialog/LinkDialog"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { useAIAnnotation } from "@/hooks/useAIAnnotation"
import { useSelection } from "@/hooks/useSelection"
import { toast } from "sonner"

import type { Document, ExportFormat } from "@/types"
import { DocumentPanel } from "@/components/dashboard/DocumentPanel/DocumentPanel"
import { DocumentUploadDialog } from "@/components/dashboard/DocumentUploadDialog/DocumentUploadDialog"
import { ExportDialog } from "@/components/dashboard/ExportDialog/ExportDialog"
import { FineTuningPanel } from "@/components/dashboard/FineTuningPanel/FineTuningPanel"
import { NERTrainingPanel } from "@/components/dashboard/NERTrainingPanel/NERTrainingPanel"
import { ClassificationPanel } from "@/components/dashboard/ClassificationPanel/ClassificationPanel"
import { TrainingJobsPanel } from "@/components/dashboard/TrainingJobsPanel/TrainingJobsPanel"
import { SelectionMenu } from "@/components/dashboard/SelectionMenu/SelectionMenu"
import { SidebarPanel } from "@/components/dashboard/SidebarPanel/SidebarPanel"

type DialogType = "entity" | "event" | "link" | null
type AITrainingTab = "fine-tuning" | "ner-training" | "classification" | "training-jobs" | null

export function Dashboard() {
  const [activeTab, setActiveTab] = useState<"annotate" | "graph">("annotate")
  const [document, setDocument] = useState<Document | null>(null)
  const [openDialog, setOpenDialog] = useState<DialogType>(null)
  const [showUploadDialog, setShowUploadDialog] = useState(false)
  const [layoutMode, setLayoutMode] = useState<"stacked" | "sidebyside">("stacked")
  const [aiTrainingOpen, setAiTrainingOpen] = useState(false)
  const [aiTrainingTab, setAiTrainingTab] = useState<AITrainingTab>(null)
  const aiTrainingRef = useRef<HTMLDivElement>(null)

  // TODO: We have similar selectors in multiple parts of the app. Maybe reuse those somehow instead of targeting here.
  // Close AI Training dropdown on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (aiTrainingRef.current && !aiTrainingRef.current.contains(e.target as Node)) {
        setAiTrainingOpen(false)
      }
    }
    window.document.addEventListener("mousedown", handleClick)
    return () => window.document.removeEventListener("mousedown", handleClick)
  }, [])

  const {
    selectionRef,
    selection,
    handleSelection,
    clearSelection,
  } = useSelection()

  const {
    config,
    promptConfig,
    prompt,
    setPrompt,
    savePromptTemplate,
    isLoading,
    error,
    results,
    textareaRef,
    updateConfig,
    updatePromptConfig,
    addEntityType,
    removeEntityType,
    addEventType,
    removeEventType,
    insertAtCursor,
    runExtraction,
  } = useAIAnnotation(document?.id ?? null)

  // TODO: While not as relevant, given this is a local app, maybe we wanna add react hook forms or smth.
  const handlePromptChange = useCallback((value: string) => {
    setPrompt(value)
  }, [setPrompt])

  const handlePromptBlur = useCallback(() => {
    savePromptTemplate(prompt)
  }, [savePromptTemplate, prompt])

  const documentsQuery = useDocumentsQuery()
  const documents = documentsQuery.data ?? []
  const spansQuery = useDocumentSpansQuery(document?.id ?? null, 200, 0)
  const spans = spansQuery.data ?? []
  const entitiesQuery = useDocumentEntitiesQuery(document?.id ?? null)
  const entities = entitiesQuery.data ?? []
  const eventsQuery = useDocumentEventsQuery(document?.id ?? null)
  const events = eventsQuery.data ?? []

  // Model registry
  const modelRegistryQuery = useModelRegistryQuery()
  const registeredModels = modelRegistryQuery.data ?? []
  const registerModelMutation = useRegisterModelMutation()
  const unregisterModelMutation = useUnregisterModelMutation()
  const loadModelMutation = useLoadModelMutation()
  const unloadModelMutation = useUnloadModelMutation()

  const handleDialogOpen = (type: DialogType) => {
    setOpenDialog(type)
  }

  const handleDialogClose = () => {
    setOpenDialog(null)
    clearSelection()
  }

  const handleSelectDocument = (doc: Document) => {
    setDocument(doc)
    clearSelection()
  }

  const handleDocumentCreated = async () => {
    await documentsQuery.refetch()
    clearSelection()
  }

  const handleDocumentUpdated = async (updatedDoc: Document) => {
    setDocument(updatedDoc)
    clearSelection()
  }

  const handleExport = async (
    docId: number,
    format: ExportFormat,
    template?: string,
  ) => {
    try {
      const blob = await exportDocument(docId, format, template)
      const url = URL.createObjectURL(blob)
      const linkEl = window.document.createElement("a")
      linkEl.href = url
      linkEl.download = `${docId}.${format === "custom" ? "txt" : format}`
      window.document.body.appendChild(linkEl)
      linkEl.click()
      window.document.body.removeChild(linkEl)
      URL.revokeObjectURL(url)
      toast.success("Export successful")
    } catch (error: unknown) {
      toast.error("Export failed", { description: String(error) })
    }
  }

  return (
    <div className="flex h-screen flex-col bg-background">
      <header className="flex shrink-0 items-center justify-between border-b px-6 py-3">
        <div className="flex items-center gap-4">
          <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">
            Eliceus
          </p>
          <div className="flex gap-2">
            <Button
              variant={activeTab === "annotate" && !aiTrainingTab ? "default" : "outline"}
              size="sm"
              onClick={() => { setActiveTab("annotate"); setAiTrainingTab(null) }}
            >
              Annotator
            </Button>
            <Button
              variant={activeTab === "graph" ? "default" : "outline"}
              size="sm"
              onClick={() => { setActiveTab("graph"); setAiTrainingTab(null) }}
            >
              Graph
            </Button>
            <div ref={aiTrainingRef} className="relative">
              <Button
                variant={aiTrainingTab ? "default" : "outline"}
                size="sm"
                onClick={() => setAiTrainingOpen((o) => !o)}
                className="gap-1"
              >
                AI Training
                <ChevronDown className="h-3 w-3" />
              </Button>
              {aiTrainingOpen && (
                <div className="absolute left-0 top-full mt-1 w-48 rounded-md border bg-popover p-1 shadow-md">
                  {(
                    [
                      { value: "fine-tuning" as AITrainingTab, label: "Fine-Tuning" },
                      { value: "ner-training" as AITrainingTab, label: "NER Training" },
                      { value: "classification" as AITrainingTab, label: "Classification" },
                      { value: "training-jobs" as AITrainingTab, label: "Training Jobs" },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.value}
                      className={`flex w-full items-center rounded-sm px-2 py-1.5 text-xs ${
                        aiTrainingTab === item.value
                          ? "bg-accent text-accent-foreground"
                          : "text-popover-foreground hover:bg-accent"
                      }`}
                      onClick={() => {
                        setAiTrainingTab(item.value)
                        setActiveTab("annotate")
                        setAiTrainingOpen(false)
                      }}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {activeTab === "annotate" && !aiTrainingTab && (
          <div className="flex items-center gap-1 rounded-md border p-0.5">
            <Button
              variant={layoutMode === "stacked" ? "default" : "ghost"}
              size="icon-xs"
              onClick={() => setLayoutMode("stacked")}
              title="Stacked layout"
            >
              <Rows2 className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant={layoutMode === "sidebyside" ? "default" : "ghost"}
              size="icon-xs"
              onClick={() => setLayoutMode("sidebyside")}
              title="Side-by-side layout"
            >
              <Columns2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        )}

        <p className="text-xs text-muted-foreground">{API_URL}</p>
      </header>

      {activeTab === "annotate" && !aiTrainingTab && (
        <div className="flex min-h-0 flex-1 gap-4 p-4">
          <Card className="flex shrink-0 w-60 flex-col">
            <DocumentPanel
              documents={documents}
              selectedId={document?.id ?? null}
              onSelect={handleSelectDocument}
              onUpload={() => setShowUploadDialog(true)}
            />
          </Card>

          <Card className="flex min-w-0 flex-1 overflow-hidden">
            <AnnotateView
              document={document}
              selectionRef={selectionRef}
              onSelectionChange={handleSelection}
              onDocumentUpdated={handleDocumentUpdated}
              prompt={prompt}
              onPromptChange={handlePromptChange}
              onPromptBlur={handlePromptBlur}
              isLoading={isLoading}
              error={error}
              results={results}
              textareaRef={textareaRef}
              onRunExtraction={runExtraction}
              layoutMode={layoutMode}
            />
          </Card>

          <Card className="flex shrink-0 w-72 flex-col overflow-hidden">
            <SidebarPanel
              spans={spans}
              entities={entities}
              events={events}
              config={config}
              onUpdateConfig={updateConfig}
              promptConfig={promptConfig}
              onUpdatePromptConfig={updatePromptConfig}
              onAddEntityType={addEntityType}
              onRemoveEntityType={removeEntityType}
              onAddEventType={addEventType}
              onRemoveEventType={removeEventType}
              onInsertToken={insertAtCursor}
              registeredModels={registeredModels}
              onRegisterModel={(name, path) => registerModelMutation.mutate({ name, path })}
              onUnregisterModel={(name) => unregisterModelMutation.mutate(name)}
              onLoadModel={(name) => loadModelMutation.mutate(name)}
              onUnloadModel={(name) => unloadModelMutation.mutate(name)}
            />
          </Card>
        </div>
      )}

      {aiTrainingTab === "fine-tuning" && (
        <div className="flex min-h-0 flex-1">
          <FineTuningPanel />
        </div>
      )}

      {aiTrainingTab === "ner-training" && (
        <div className="flex min-h-0 flex-1">
          <NERTrainingPanel />
        </div>
      )}

      {aiTrainingTab === "classification" && (
        <div className="flex min-h-0 flex-1">
          <ClassificationPanel />
        </div>
      )}

      {aiTrainingTab === "training-jobs" && (
        <div className="flex min-h-0 flex-1">
          <TrainingJobsPanel />
        </div>
      )}

      {activeTab === "graph" && (
        <div className="flex min-h-0 flex-1">
          <GraphView />
        </div>
      )}

      <SelectionMenu
        selection={selection}
        onEntity={() => handleDialogOpen("entity")}
        onEvent={() => handleDialogOpen("event")}
        onLink={() => handleDialogOpen("link")}
      />

      <DocumentUploadDialog
        open={showUploadDialog}
        onOpenChange={setShowUploadDialog}
        onDocumentCreated={handleDocumentCreated}
      />

      {document && (
        <ExportDialog
          documentId={document.id}
          onExport={handleExport}
        />
      )}

      <EntityDialog
        documentId={document?.id ?? null}
        selection={selection}
        open={openDialog === "entity"}
        onOpenChange={(open) => {
          if (!open) handleDialogClose()
        }}
      />

      <EventDialog
        documentId={document?.id ?? null}
        selection={selection}
        open={openDialog === "event"}
        onOpenChange={(open) => {
          if (!open) handleDialogClose()
        }}
      />

      <LinkDialog
        entities={entities}
        events={events}
        open={openDialog === "link"}
        onOpenChange={(open) => {
          if (!open) handleDialogClose()
        }}
      />
    </div>
  )
}
