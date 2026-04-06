import { useState } from "react"

import { Columns2, Rows2 } from "lucide-react"

import { API_URL } from "@/api/config"
import {
  useDocumentEntitiesQuery,
  useDocumentEventsQuery,
  useDocumentSpansQuery,
  useDocumentsQuery,
} from "@/api/knowledge"
import { GraphView } from "@/components/GraphView"
import { AnnotateView } from "@/components/dashboard/AnnotateView"
import { DocumentPanel } from "@/components/dashboard/DocumentPanel"
import { DocumentUploadDialog } from "@/components/dashboard/DocumentUploadDialog"
import { EntityDialog } from "@/components/dashboard/EntityDialog"
import { EventDialog } from "@/components/dashboard/EventDialog"
import { LinkDialog } from "@/components/dashboard/LinkDialog"
import { SelectionMenu } from "@/components/dashboard/SelectionMenu"
import { SidebarPanel } from "@/components/dashboard/SidebarPanel"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { useAIAnnotation } from "@/hooks/useAIAnnotation"
import { useSelection } from "@/hooks/useSelection"
import type { Document } from "@/types"

type DialogType = "entity" | "event" | "link" | null

export function Dashboard() {
  const [activeTab, setActiveTab] = useState<"annotate" | "graph">("annotate")
  const [document, setDocument] = useState<Document | null>(null)
  const [status, setStatus] = useState<string | null>(null)
  const [openDialog, setOpenDialog] = useState<DialogType>(null)
  const [showUploadDialog, setShowUploadDialog] = useState(false)
  const [layoutMode, setLayoutMode] = useState<"stacked" | "sidebyside">("stacked")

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
  } = useAIAnnotation(document?.body)

  const documentsQuery = useDocumentsQuery()
  const documents = documentsQuery.data ?? []
  const spansQuery = useDocumentSpansQuery(document?.id ?? null, 200, 0)
  const spans = spansQuery.data ?? []
  const entitiesQuery = useDocumentEntitiesQuery(document?.id ?? null)
  const entities = entitiesQuery.data ?? []
  const eventsQuery = useDocumentEventsQuery(document?.id ?? null)
  const events = eventsQuery.data ?? []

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

  return (
    <div className="flex h-screen flex-col bg-background">
      <header className="flex shrink-0 items-center justify-between border-b px-6 py-3">
        <div className="flex items-center gap-4">
          <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">
            Eliceus
          </p>
          <div className="flex gap-2">
            <Button
              variant={activeTab === "annotate" ? "default" : "outline"}
              size="sm"
              onClick={() => setActiveTab("annotate")}
            >
              Annotator
            </Button>
            <Button
              variant={activeTab === "graph" ? "default" : "outline"}
              size="sm"
              onClick={() => setActiveTab("graph")}
            >
              Graph
            </Button>
          </div>
        </div>

        {activeTab === "annotate" && (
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

      {status && (
        <div className="shrink-0 border-b px-6 py-2 text-xs text-muted-foreground">
          {status}
        </div>
      )}

      {activeTab === "annotate" && (
        <div className="flex min-h-0 flex-1 gap-4 p-4">
          <Card className="flex shrink-0 w-60 flex-col">
            <DocumentPanel
              documents={documents}
              selectedId={document?.id ?? null}
              onSelect={handleSelectDocument}
              onUpload={() => setShowUploadDialog(true)}
            />
          </Card>

          <Card className="flex min-w-0 flex-1 overflow-y-auto">
            <AnnotateView
              document={document}
              selectionRef={selectionRef}
              onSelectionChange={handleSelection}
              onDocumentUpdated={handleDocumentUpdated}
              prompt={prompt}
              onPromptChange={setPrompt}
              isLoading={isLoading}
              error={error}
              results={results}
              textareaRef={textareaRef}
              onRunExtraction={runExtraction}
              layoutMode={layoutMode}
            />
          </Card>

          <Card className="flex shrink-0 w-72 flex-col overflow-y-auto">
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
            />
          </Card>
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

      <EntityDialog
        documentId={document?.id ?? null}
        selection={selection}
        open={openDialog === "entity"}
        onOpenChange={(open) => {
          if (!open) handleDialogClose()
        }}
        onStatus={setStatus}
      />

      <EventDialog
        documentId={document?.id ?? null}
        selection={selection}
        open={openDialog === "event"}
        onOpenChange={(open) => {
          if (!open) handleDialogClose()
        }}
        onStatus={setStatus}
      />

      <LinkDialog
        entities={entities}
        events={events}
        open={openDialog === "link"}
        onOpenChange={(open) => {
          if (!open) handleDialogClose()
        }}
        onStatus={setStatus}
      />
    </div>
  )
}
