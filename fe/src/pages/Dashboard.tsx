import { useEffect, useMemo, useState } from "react"

import { Columns2, Rows2 } from "lucide-react"
import { toast } from "sonner"

import { API_URL } from "@/api/config"
import {
  useCollectionDocumentsQuery,
  useCollectionEntitiesQuery,
  useCollectionEventsQuery,
  useCollectionsQuery,
  useCreateCollectionMutation,
  useCreateDocumentMutation,
  useDocumentAnnotationsQuery,
  useUpdateCollectionMutation,
  useDocumentPartsQuery,
  useDocumentSpansQuery,
  useRunExtractionMutation,
} from "@/api/knowledge"
import { GraphView } from "@/components/GraphView"
import { AnnotateView } from "@/components/dashboard/AnnotateView/AnnotateView"
import { CollectionPanel } from "@/components/dashboard/CollectionPanel/CollectionPanel"
import { CreateDialog } from "@/components/dashboard/CreateDialog/CreateDialog"
import { DocumentPartDialog } from "@/components/dashboard/DocumentPartDialog/DocumentPartDialog"
import { EntityDialog } from "@/components/dashboard/EntityDialog"
import { EventDialog } from "@/components/dashboard/EventDialog/EventDialog"
import { LinkDialog } from "@/components/dashboard/LinkDialog/LinkDialog"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { useAIExtraction } from "@/hooks/useAIExtraction"
import { useExtractionStream } from "@/hooks/useExtractionStream"
import { useSelection } from "@/hooks/useSelection"
import type { Collection, Document, DocumentPart, DocumentWithParts, UpdateCollectionPayload } from "@/types"
import { SelectionMenu } from "@/components/dashboard/SelectionMenu/SelectionMenu"
import { SidebarPanel } from "@/components/dashboard/SidebarPanel/SidebarPanel"

type DialogType = "entity" | "event" | "link" | null

export function Dashboard() {
  const [activeTab, setActiveTab] = useState<"annotate" | "graph">("annotate")
  const [selectedCollection, setSelectedCollection] = useState<Collection | null>(null)
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null)
  const [selectedPartId, setSelectedPartId] = useState<number | null>(null)
  const [openDialog, setOpenDialog] = useState<DialogType>(null)
  const [showCreateDocumentDialog, setShowCreateDocumentDialog] = useState(false)
  const [showCreateCollectionDialog, setShowCreateCollectionDialog] = useState(false)
  const [showPartDialog, setShowPartDialog] = useState(false)
  const [editingPart, setEditingPart] = useState<DocumentPart | null>(null)
  const [layoutMode, setLayoutMode] = useState<"stacked" | "sidebyside">("stacked")
  const [prompt, setPrompt] = useState("")
  const [debugMode, setDebugMode] = useState(false)

  const {
    selectionRef,
    selection,
    handleSelection,
    clearSelection,
  } = useSelection()

  const {
    isLoading: isExtracting,
    error: extractionError,
    results: extractionResults,
    textareaRef,
    runExtraction,
  } = useAIExtraction()

  const {
    streamText,
    isStreaming,
    streamError,
    streamResults,
    runStream,
  } = useExtractionStream()

  const collectionsQuery = useCollectionsQuery()
  const collections = collectionsQuery.data ?? []
  const documentsQuery = useCollectionDocumentsQuery(selectedCollection?.id ?? null)
  const documents = documentsQuery.data ?? []
  const documentPartsQuery = useDocumentPartsQuery(selectedDocument?.id ?? null)
  const documentPartsMemo = useMemo(() => documentPartsQuery.data ?? [], [documentPartsQuery.data])
  const spansQuery = useDocumentSpansQuery(selectedDocument?.id ?? null, 200, 0)
  const spans = spansQuery.data ?? []
  const entitiesQuery = useCollectionEntitiesQuery(selectedCollection?.id ?? null)
  const entities = entitiesQuery.data ?? []
  const eventsQuery = useCollectionEventsQuery(selectedCollection?.id ?? null)
  const events = eventsQuery.data ?? []
  const annotationsQuery = useDocumentAnnotationsQuery(selectedDocument?.id ?? null)
  const annotations = annotationsQuery.data ?? []
  // TODO: Add snake_case to camelCase transformations
  const entityTypeColors = selectedCollection?.entity_type_colors ?? null
  const entityBorderColor = selectedCollection?.entity_border_color ?? null
  const eventBorderColor = selectedCollection?.event_border_color ?? null

  const selectedDocumentWithParts: DocumentWithParts | null = selectedDocument
    ? { ...selectedDocument, parts: documentPartsMemo }
    : null

  useEffect(() => {
    if (selectedDocument && documentPartsMemo.length > 0 && selectedPartId === null) {
      requestAnimationFrame(() => {
        setSelectedPartId(documentPartsMemo[0].id)
      })
    }
  }, [selectedDocument, documentPartsMemo, selectedPartId])

  const createCollectionMutation = useCreateCollectionMutation()
  const createDocumentMutation = useCreateDocumentMutation()
  const updateCollectionMutation = useUpdateCollectionMutation()
  const extractionMutation = useRunExtractionMutation()

  const handleDialogOpen = (type: DialogType) => {
    setOpenDialog(type)
  }

  const handleDialogClose = () => {
    setOpenDialog(null)
    clearSelection()
  }

  const handleSelectCollection = (collection: Collection) => {
    setSelectedCollection(collection)
    setSelectedDocument(null)
    setSelectedPartId(null)
    clearSelection()
  }

  const handleSelectDocument = async (doc: Document) => {
    setSelectedDocument(doc)
    setSelectedPartId(null)
    clearSelection()
  }

  const handleAddPart = () => {
    setEditingPart(null)
    setShowPartDialog(true)
  }

  const handleEditPart = (part: DocumentPart) => {
    setEditingPart(part)
    setShowPartDialog(true)
  }

  const handleDocumentUpdated = (updatedDoc: DocumentWithParts) => {
    setSelectedDocument(updatedDoc)
    clearSelection()
  }

  const handleUpdateCollection = (id: number, payload: UpdateCollectionPayload) => {
    updateCollectionMutation.mutate({ id, payload }, {
      onSuccess: (updated) => {
        setSelectedCollection(updated)
      },
    })
  }

  const handleRunExtraction = () => {
    if (!selectedCollection || !selectedPartId) return
    if (debugMode) {
      runStream(selectedCollection.id, selectedPartId)
    } else {
      runExtraction(
        (collId, partId) => extractionMutation.mutateAsync({ collectionId: collId, documentPartId: partId }),
        selectedCollection.id,
        selectedPartId,
      )
    }
  }

  const handleInsertToken = (token: string) => {
    setPrompt((prev) => prev + token)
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

      {activeTab === "annotate" && (
        <div className="flex min-h-0 flex-1 gap-4 p-4">
          <Card className="flex shrink-0 w-60 flex-col">
            <CollectionPanel
              collections={collections}
              selectedCollectionId={selectedCollection?.id ?? null}
              selectedDocumentId={selectedDocument?.id ?? null}
              selectedPartId={selectedPartId}
              documents={documents}
              documentParts={documentPartsMemo}
              onSelectCollection={handleSelectCollection}
              onSelectDocument={handleSelectDocument}
              onSelectPart={setSelectedPartId}
              onCreateCollection={() => setShowCreateCollectionDialog(true)}
              onUploadDocument={() => setShowCreateDocumentDialog(true)}
              onAddPart={handleAddPart}
            />
          </Card>

          <Card className="flex min-w-0 flex-1 overflow-hidden">
            {/* TODO: This view is starting to get quite a lot of props. Think about using a context. */}
            <AnnotateView
              document={selectedDocumentWithParts}
              selectedPartId={selectedPartId}
              onSelectPart={setSelectedPartId}
              selectionRef={selectionRef}
              onSelectionChange={handleSelection}
              onDocumentUpdated={handleDocumentUpdated}
              prompt={prompt}
              onPromptChange={setPrompt}
              isLoading={debugMode ? isStreaming : isExtracting}
              error={debugMode ? streamError : extractionError}
              results={debugMode ? streamResults : extractionResults}
              textareaRef={textareaRef}
              onRunExtraction={handleRunExtraction}
              layoutMode={layoutMode}
              debugMode={debugMode}
              onDebugToggle={setDebugMode}
              streamText={streamText}
              isStreaming={isStreaming}
              streamError={streamError}
              streamResults={streamResults}
              annotations={annotations}
              entityTypeColors={entityTypeColors}
              entityBorderColor={entityBorderColor}
              eventBorderColor={eventBorderColor}
              entities={entities}
              onAddPart={handleAddPart}
              onEditPart={handleEditPart}
            />
          </Card>

          <Card className="flex shrink-0 w-72 flex-col overflow-hidden">
            <SidebarPanel
              spans={spans}
              entities={entities}
              events={events}
              collection={selectedCollection}
              onUpdateCollection={handleUpdateCollection}
              onInsertToken={handleInsertToken}
              isSaving={updateCollectionMutation.isPending}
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

      <CreateDialog
        open={showCreateDocumentDialog}
        onOpenChange={setShowCreateDocumentDialog}
        title="Create Document"
        titleLabel="Title (optional)"
        placeholder="My document"
        isPending={createDocumentMutation.isPending}
        onCreate={async (title: string) => {
          if (!selectedCollection) return
          await createDocumentMutation.mutateAsync({
            title: title || null,
            collection_id: selectedCollection.id,
          })
        }}
        onSuccess={async () => {
          await documentsQuery.refetch()
          toast.success("Document created")
        }}
      />

      <DocumentPartDialog
        open={showPartDialog}
        onOpenChange={setShowPartDialog}
        documentId={selectedDocument?.id ?? 0}
        editingPart={editingPart}
        onPartCreated={async () => {
          if (selectedDocument) {
            await documentPartsQuery.refetch()
          }
        }}
      />

      <EntityDialog
        documentPartId={selectedPartId}
        selection={selection}
        open={openDialog === "entity"}
        onOpenChange={(open) => {
          if (!open) handleDialogClose()
        }}
      />

      <EventDialog
        documentPartId={selectedPartId}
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

      <CreateDialog
        open={showCreateCollectionDialog}
        onOpenChange={setShowCreateCollectionDialog}
        title="Create Collection"
        titleLabel="Title"
        placeholder="My collection"
        isPending={createCollectionMutation.isPending}
        onCreate={async (title: string) => {
          await createCollectionMutation.mutateAsync({ title })
        }}
        onSuccess={() => {
          toast.success("Collection created")
        }}
      />
    </div>
  )
}
