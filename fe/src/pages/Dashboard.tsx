import { useEffect, useMemo, useState } from "react"

import { Columns2, Rows2 } from "lucide-react"
import { toast } from "sonner"

import { API_URL } from "@/api/config"
import {
  useCollectionDocumentsQuery,
  useCollectionEntitiesQuery,
  useCollectionEventsQuery,
  useCollectionRelationsQuery,
  useCollectionsQuery,
  useCreateCollectionMutation,
  useCreateDocumentMutation,
  useCreateLinkMutation,
  useDeleteLinkMutation,
  useDocumentAnnotationsQuery,
  useEntityFollowUpMutation,
  useUpdateCollectionMutation,
  useDocumentPartsQuery,
  useDocumentSpansQuery,
  useRunExtractionMutation,
  useSaveExtractionMutation,
} from "@/api/knowledge"
import { GraphView } from "@/components/GraphView"
import { AnnotateView } from "@/components/dashboard/AnnotateView/AnnotateView"
import { ChatWidget } from "@/components/dashboard/ChatWidget/ChatWidget"
import { CollectionPanel } from "@/components/dashboard/CollectionPanel/CollectionPanel"
import { CreateDialog } from "@/components/dashboard/CreateDialog/CreateDialog"
import { DocumentPartDialog } from "@/components/dashboard/DocumentPartDialog/DocumentPartDialog"
import { EntityDialog } from "@/components/dashboard/EntityDialog"
import { EventDialog } from "@/components/dashboard/EventDialog/EventDialog"
import { LinkDialog } from "@/components/dashboard/LinkDialog/LinkDialog"
import { SemanticView } from "@/components/dashboard/SemanticView/SemanticView"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useAIExtraction } from "@/hooks/useAIExtraction"
import { useExtractionStream } from "@/hooks/useExtractionStream"
import { useSelection } from "@/hooks/useSelection"
import type { Annotation, Collection, Document, DocumentPart, DocumentWithParts, ExtractionSaveSummary, Link, UpdateCollectionPayload } from "@/types"
import { SelectionMenu } from "@/components/dashboard/SelectionMenu/SelectionMenu"
import { SidebarPanel } from "@/components/dashboard/SidebarPanel/SidebarPanel"
import { DOCUMENT_VIEWER_TEXT, SIDEBAR_NAVIGATION_TEXT } from "@/components/dashboard/DocumentViewer/constants"
import { DEFAULT_EXTRACTION_PROMPT } from "@/lib/constants"

type DialogType = "entity" | "event" | "link" | null

export function Dashboard() {
  const [activeTab, setActiveTab] = useState<"annotate" | "graph" | "semantic">("annotate")
  const [selectedCollection, setSelectedCollection] = useState<Collection | null>(null)
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null)
  const [selectedPartId, setSelectedPartId] = useState<number | null>(null)
  const [openDialog, setOpenDialog] = useState<DialogType>(null)
  const [showCreateDocumentDialog, setShowCreateDocumentDialog] = useState(false)
  const [showCreateCollectionDialog, setShowCreateCollectionDialog] = useState(false)
  const [showPartDialog, setShowPartDialog] = useState(false)
  const [editingPart, setEditingPart] = useState<DocumentPart | null>(null)
  const [layoutMode, setLayoutMode] = useState<"stacked" | "sidebyside">("stacked")
  const [prompt, setPrompt] = useState(DEFAULT_EXTRACTION_PROMPT)
  const [debugMode, setDebugMode] = useState(false)
  const [highlightedSpanId, setHighlightedSpanId] = useState<number | null>(null)
  const [autoSwitchParts, setAutoSwitchParts] = useState(() => {
    try {
      // TODO: Should this be a BE config? Possibly so. Think about it.
      return localStorage.getItem("eliceus:autoSwitchParts") === "true"
    } catch {
      return false
    }
  })
  const [partSwitchDialog, setPartSwitchDialog] = useState<{ targetPartId: number; targetPartLabel: string; targetSpanId: number } | null>(null)
  const [highlightedListItem, setHighlightedListItem] = useState<{ itemType: "span" | "entity" | "event"; itemId: number } | null>(null)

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
  const linksQuery = useCollectionRelationsQuery(selectedCollection?.id ?? null)
  const links = linksQuery.data ?? []
  const annotationsQuery = useDocumentAnnotationsQuery(selectedDocument?.id ?? null)
  const annotations = annotationsQuery.data ?? []
  // TODO: Add snake_case to camelCase transformations
  const entityTypeColors = selectedCollection?.entity_type_colors ?? null
  const entityBorderColor = selectedCollection?.entity_border_color ?? null
  const eventBorderColor = selectedCollection?.event_border_color ?? null
  const relationTypeColors = selectedCollection?.relation_type_colors ?? null
  const relationBorderColor = selectedCollection?.relation_border_color ?? null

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
  // TODO: These are instantiated the same. Keep these in mind.
  const saveExtractionMutation = useSaveExtractionMutation(selectedCollection?.id ?? null)
  const entityFollowUpMutation = useEntityFollowUpMutation(selectedCollection?.id ?? null)
  const deleteLinkMutation = useDeleteLinkMutation()
  const createLinkMutation = useCreateLinkMutation()
  const [saveSummary, setSaveSummary] = useState<ExtractionSaveSummary | null>(null)
  const [followUpDebug, setFollowUpDebug] = useState<{ results: Array<{ eventLabel: string; entities_found: number; entities: Array<{ label: string; type: string; role?: string; is_new?: boolean }> }> } | null>(null)
  const findingEntitiesEventId = entityFollowUpMutation.isPending
    ? (entityFollowUpMutation.variables?.eventIds?.[0] ?? null)
    : null

  const handleDialogOpen = (type: DialogType) => {
    setOpenDialog(type)
  }

  const handleDialogClose = () => {
    setOpenDialog(null)
    clearSelection()
    setHighlightedSpanId(null)
  }

  const handleSelectCollection = (collection: Collection) => {
    setSelectedCollection(collection)
    setSelectedDocument(null)
    setSelectedPartId(null)
    setHighlightedSpanId(null)
    clearSelection()
  }

  const handleSelectDocument = async (doc: Document) => {
    setSelectedDocument(doc)
    setSelectedPartId(null)
    setHighlightedSpanId(null)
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

  const handleUpdateSemanticCollection = (payload: UpdateCollectionPayload) => {
    if (!selectedCollection) return Promise.reject(new Error("No collection selected"))
    return new Promise<void>((resolve, reject) => {
      updateCollectionMutation.mutate(
        { id: selectedCollection.id, payload },
        {
          onSuccess: (updated) => {
            setSelectedCollection(updated)
            resolve()
          },
          onError: reject,
        },
      )
    })
  }

  const handleRunExtraction = () => {
    if (!selectedCollection || !selectedPartId) return
    setSaveSummary(null)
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

  const handleSaveExtraction = () => {
    const resultsToSave = debugMode ? streamResults : extractionResults
    if (!resultsToSave || !selectedPartId) return
    saveExtractionMutation.mutate(
      {
        document_part_id: selectedPartId,
        entities: resultsToSave.entities,
        events: resultsToSave.events,
        relations: resultsToSave.relations,
      },
      {
        onSuccess: (result) => {
          setSaveSummary(result)
          const parts: string[] = []
          if (result.entities_created) parts.push(`${result.entities_created} entities`)
          if (result.events_created) parts.push(`${result.events_created} events`)
          if (result.relations_created) parts.push(`${result.relations_created} relations`)
          const msg = parts.length ? `Saved: ${parts.join(", ")}` : "Nothing saved"
          if (result.events_skipped.length) {
            const firstSkipped = result.events_skipped[0]
            toast.warning(
              `${msg}. ${result.events_skipped.length} event(s) without entity overlap`,
              firstSkipped.event_id ? {
                action: {
                  label: "Find entities",
                  onClick: () => handleFindEntities(firstSkipped.event_id),
                },
              } : undefined,
            )
          } else if (result.relations_skipped?.length) {
            toast.warning(`${msg}. ${result.relations_skipped.length} relation(s) could not be created`)
          } else {
            toast.success(msg)
          }
        },
        onError: () => {
          toast.error("Failed to save extraction results")
        },
      },
    )
  }

  const handleFindEntities = (eventId: number, partId?: number) => {
    const targetPartId = partId ?? selectedPartId
    if (!targetPartId) return
    entityFollowUpMutation.mutate(
      { documentPartId: targetPartId, eventIds: [eventId] },
      {
        onSuccess: (result) => {
          const r = result.results?.[0]
          if (r?.error) {
            toast.error(`Find entities failed: ${r.error}`)
            setFollowUpDebug({
              results: [{ eventLabel: r.event_label, entities_found: 0, entities: [] }],
            })
            return
          }
          if (r) {
            toast.success(`Found ${r.entities_found} entity(ies) for "${r.event_label}"`)
            setFollowUpDebug({
              results: [{ eventLabel: r.event_label, entities_found: r.entities_found, entities: r.entities ?? [] }],
            })
          }
        },
        onError: () => {
          toast.error("Failed to find entities")
        },
      },
    )
  }

  const handleFindEntitiesBatch = (eventIds: Array<{ eventId: number; partId: number }>) => {
    if (!eventIds.length) return
    const targetPartId = eventIds[0].partId
    entityFollowUpMutation.mutate(
      { documentPartId: targetPartId, eventIds: eventIds.map(e => e.eventId) },
      {
        onSuccess: (result) => {
          const total = result.total_entities_found ?? 0
          toast.success(`Found ${total} entity(ies) across ${result.results.length} event(s)`)
          setFollowUpDebug({
            results: result.results.map(r => ({
              eventLabel: r.event_label,
              entities_found: r.entities_found,
              entities: r.entities ?? [],
            })),
          })
        },
        onError: () => {
          toast.error("Failed to find entities")
        },
      },
    )
  }

  const handleInsertToken = (token: string) => {
    setPrompt((prev) => prev + token)
  }

  const handleNavigateToItem = (itemType: "span" | "entity" | "event", itemId: number) => {
    let targetAnn: Annotation | null = null
    if (itemType === "span") {
      targetAnn = annotations.find((a) => a.span_id === itemId) ?? null
    } else if (itemType === "entity") {
      targetAnn = annotations.find((a) => a.entity?.id === itemId) ?? null
    } else {
      targetAnn = annotations.find((a) => a.event?.id === itemId) ?? null
    }
    if (!targetAnn) return
    const targetPart = documentPartsMemo.find((p) => p.id === targetAnn.document_part_id)
    if (!targetPart) return
    if (targetAnn.document_part_id === selectedPartId) {
      setHighlightedSpanId(targetAnn.span_id)
      return
    }
    if (autoSwitchParts) {
      setSelectedPartId(targetAnn.document_part_id)
      setHighlightedSpanId(targetAnn.span_id)
      return
    }
    setPartSwitchDialog({ targetPartId: targetAnn.document_part_id, targetPartLabel: `Part ${targetPart.position + 1}`, targetSpanId: targetAnn.span_id })
  }

  const handleConfirmPartSwitch = () => {
    if (!partSwitchDialog) return
    setSelectedPartId(partSwitchDialog.targetPartId)
    setHighlightedSpanId(partSwitchDialog.targetSpanId)
    setPartSwitchDialog(null)
  }

  const handleAutoSwitchToggle = () => {
    setAutoSwitchParts((prev) => {
      const next = !prev
      try {
        localStorage.setItem("eliceus:autoSwitchParts", String(next))
      } catch {
        // TODO: Umm... NO? Do not ignore storage errors.
        // ignore storage errors
      }
      return next
    })
  }

  const handleShowInSidebar = (itemType: "span" | "entity" | "event", itemId: number) => {
    setHighlightedListItem({ itemType, itemId })
  }

  const handleDeleteLink = (link: Link) => {
    deleteLinkMutation.mutate({
      from_type: link.from_type,
      from_id: link.from_id,
      to_type: link.to_type,
      to_id: link.to_id,
      relation: link.relation,
    }, {
      onSuccess: () => {
        toast.success("Relation deleted")
      },
    })
  }

  const handleEditLink = (link: Link) => {
    const newRelation = window.prompt("Edit relation type:", link.relation)
    if (newRelation && newRelation !== link.relation) {
      deleteLinkMutation.mutate({
        from_type: link.from_type,
        from_id: link.from_id,
        to_type: link.to_type,
        to_id: link.to_id,
        relation: link.relation,
      }, {
        onSuccess: () => {
          createLinkMutation.mutate({
            from_type: link.from_type,
            from_id: link.from_id,
            to_type: link.to_type,
            to_id: link.to_id,
            relation: newRelation.toUpperCase().replace(/\s+/g, "_"),
          })
        },
      })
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
            <Button
              variant={activeTab === "semantic" ? "default" : "outline"}
              size="sm"
              onClick={() => setActiveTab("semantic")}
            >
              Semantic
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
              onSaveExtraction={handleSaveExtraction}
              isSavingExtraction={saveExtractionMutation.isPending}
              saveSummary={saveSummary}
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
               relationTypeColors={relationTypeColors}
               relationBorderColor={relationBorderColor}
               entities={entities}
               events={events}
               onAddPart={handleAddPart}
               onEditPart={handleEditPart}
               highlightedSpanId={highlightedSpanId}
               onShowInSidebar={handleShowInSidebar}
               onFindEntities={handleFindEntities}
               findingEntitiesEventId={findingEntitiesEventId}
              />
            </Card>

           <Card className="flex shrink-0 w-72 flex-col overflow-hidden">
             <SidebarPanel
               spans={spans}
               entities={entities}
               events={events}
               links={links}
               collection={selectedCollection}
               selectedPartId={selectedPartId}
               annotations={annotations}
               onUpdateCollection={handleUpdateCollection}
               onInsertToken={handleInsertToken}
               onNavigateToItem={handleNavigateToItem}
               autoSwitchParts={autoSwitchParts}
               onAutoSwitchPartsChange={handleAutoSwitchToggle}
               highlightedListItem={highlightedListItem}
               isSaving={updateCollectionMutation.isPending}
               onDeleteLink={handleDeleteLink}
               onEditLink={handleEditLink}
               onFindEntities={handleFindEntities}
               onFindEntitiesBatch={handleFindEntitiesBatch}
               findingEntitiesEventId={findingEntitiesEventId}
               followUpDebug={followUpDebug}
               onClearFollowUpDebug={() => setFollowUpDebug(null)}
             />
          </Card>
        </div>
      )}

      {activeTab === "graph" && (
        <div className="flex min-h-0 flex-1">
          <GraphView
            selectedCollection={selectedCollection}
            selectedDocument={selectedDocument}
            relationTypeColors={relationTypeColors}
          />
        </div>
      )}

      {activeTab === "semantic" && (
        <div className="flex min-h-0 flex-1">
          <Card className="flex w-full flex-col overflow-hidden">
            <SemanticView
              collections={collectionsQuery.data ?? []}
              collection={selectedCollection}
              onSelectCollection={setSelectedCollection}
              onUpdateCollection={handleUpdateSemanticCollection}
              isSaving={updateCollectionMutation.isPending}
              onSelectPart={(partId) => {
                setActiveTab("annotate")
                setSelectedPartId(partId)
              }}
            />
          </Card>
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
        entities={entities}
        open={openDialog === "event"}
        onOpenChange={(open) => {
          if (!open) handleDialogClose()
        }}
      />

      <LinkDialog
        entities={entities}
        events={events}
        documentPartId={selectedPartId}
        selection={selection}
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

      <Dialog open={!!partSwitchDialog} onOpenChange={(open) => !open && setPartSwitchDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{SIDEBAR_NAVIGATION_TEXT.switchPartTitle}</DialogTitle>
            <DialogDescription>
              {partSwitchDialog && SIDEBAR_NAVIGATION_TEXT.switchPartDescription(partSwitchDialog.targetPartLabel)}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setPartSwitchDialog(null)}>
              {DOCUMENT_VIEWER_TEXT.cancel}
            </Button>
            <Button size="sm" onClick={handleConfirmPartSwitch}>
              {SIDEBAR_NAVIGATION_TEXT.switch}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ChatWidget
        collectionId={selectedCollection?.id ?? null}
        collectionTitle={selectedCollection?.title}
        documents={documents}
        documentParts={documentPartsMemo}
        selectedDocumentId={selectedDocument?.id ?? null}
        selectedPartId={selectedPartId}
      />
    </div>
  )
}
