import { useState } from "react"

import { API_URL } from "@/api/config"
import {
  useDocumentEntitiesQuery,
  useDocumentEventsQuery,
  useDocumentSpansQuery,
  useDocumentsQuery,
} from "@/api/knowledge"
import { GraphView } from "@/components/GraphView"
import { DocumentPanel } from "@/components/dashboard/DocumentPanel"
import { DocumentUploadDialog } from "@/components/dashboard/DocumentUploadDialog"
import { DocumentViewer } from "@/components/dashboard/DocumentViewer"
import { EntityDialog } from "@/components/dashboard/EntityDialog"
import { EventDialog } from "@/components/dashboard/EventDialog"
import { LinkDialog } from "@/components/dashboard/LinkDialog"
import { SelectionMenu } from "@/components/dashboard/SelectionMenu"
import { SidebarPanel } from "@/components/dashboard/SidebarPanel"
import { Button } from "@/components/ui/button"
import { useSelection } from "@/hooks/useSelection"
import type { Document } from "@/types"

type DialogType = "entity" | "event" | "link" | null

export function Dashboard() {
  const [activeTab, setActiveTab] = useState<"annotate" | "graph">("annotate")
  const [document, setDocument] = useState<Document | null>(null)
  const [status, setStatus] = useState<string | null>(null)
  const [openDialog, setOpenDialog] = useState<DialogType>(null)
  const [showUploadDialog, setShowUploadDialog] = useState(false)

  const {
    selectionRef,
    selection,
    handleSelection,
    clearSelection,
  } = useSelection()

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
        <p className="text-xs text-muted-foreground">{API_URL}</p>
      </header>

      {status && (
        <div className="shrink-0 border-b px-6 py-2 text-xs text-muted-foreground">
          {status}
        </div>
      )}

      {activeTab === "annotate" && (
        <div className="flex min-h-0 flex-1 gap-4 p-4">
          <div className="flex shrink-0 w-60 flex-col rounded-lg border bg-card p-4">
            <DocumentPanel
              documents={documents}
              selectedId={document?.id ?? null}
              onSelect={handleSelectDocument}
              onUpload={() => setShowUploadDialog(true)}
            />
          </div>

          <div className="flex min-w-0 flex-1 rounded-lg border bg-card p-4">
            <DocumentViewer
              document={document}
              selectionRef={selectionRef}
              onSelectionChange={handleSelection}
              onEntity={() => handleDialogOpen("entity")}
              onEvent={() => handleDialogOpen("event")}
              onLink={() => handleDialogOpen("link")}
            />
          </div>

          <div className="flex shrink-0 w-72 flex-col rounded-lg border bg-card p-4 overflow-y-auto">
            <SidebarPanel
              spans={spans}
              entities={entities}
              events={events}
            />
          </div>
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
