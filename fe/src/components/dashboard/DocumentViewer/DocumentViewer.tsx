import { useState, type RefObject } from "react"

import { Pencil, Save, X, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"

import { AppError } from "@/api/errors"
import { useDeleteDocumentPartMutation, useUpdateDocumentMutation } from "@/api/knowledge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { FormField, FormGrid } from "@/components/ui/form-field"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { SpanHighlight } from "@/components/dashboard/SpanHighlight/SpanHighlight"
import type { Annotation, DocumentPart, DocumentWithParts, Entity, Event, SidebarNavigationHandler } from "@/types"
import { DOCUMENT_VIEWER_TEXT } from "./constants"
import { TogglePill } from "@/components/ui/toggle-pill"
import { toggle } from "@/lib/set-utils"

type DocumentViewerProps = {
  document: DocumentWithParts | null
  selectedPartId: number | null
  onSelectPart: (partId: number) => void
  selectionRef: RefObject<HTMLDivElement | null>
  onSelectionChange: () => void
  onDocumentUpdated: (updatedDoc: DocumentWithParts) => void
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
}

export function DocumentViewer({
  document,
  selectedPartId,
  onSelectPart,
  selectionRef,
  onSelectionChange,
  onDocumentUpdated,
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
}: DocumentViewerProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [editTitle, setEditTitle] = useState("")
  const [partToDelete, setPartToDelete] = useState<DocumentPart | null>(null)
  const [visibleTypes, setVisibleTypes] = useState<Set<"entity" | "event" | "relation">>(
    new Set(["entity", "event", "relation"]),
  )
  const updateMutation = useUpdateDocumentMutation()
  const deletePartMutation = useDeleteDocumentPartMutation()

  const parts = document?.parts ?? []
  const selectedPart = parts.find((p) => p.id === selectedPartId) ?? parts[0] ?? null

  const partAnnotations = selectedPart
    ? annotations.filter((a) => a.document_part_id === selectedPart.id)
    : []

  const handleStartEdit = () => {
    if (!document) return
    setEditTitle(document.title ?? "")
    setIsEditing(true)
  }

  const handleCancelEdit = () => {
    setIsEditing(false)
    setEditTitle("")
  }

  const handleSaveEdit = async () => {
    if (!document) return
    try {
      const updatedDoc = await updateMutation.mutateAsync({
        id: document.id,
        payload: {
          title: editTitle || null,
        },
      })
      setIsEditing(false)
      setEditTitle("")
      onDocumentUpdated({ ...updatedDoc, parts: document.parts })
    } catch (error: unknown) {
      console.error(error)
      toast.error("Failed to save document", {
        description: AppError.fromUnknown(error).message,
      })
    }
  }

  const handleDeletePart = async () => {
    if (!partToDelete) return
    try {
      await deletePartMutation.mutateAsync({
        partId: partToDelete.id,
        documentId: document!.id,
      })
      toast.success(DOCUMENT_VIEWER_TEXT.deletePartSuccess)
      setPartToDelete(null)
    } catch (error: unknown) {
      console.error(error)
      toast.error(DOCUMENT_VIEWER_TEXT.deletePartError, {
        description: AppError.fromUnknown(error).message,
      })
    }
  }

  if (isEditing && document) {
    return (
      <div className="flex h-full w-full flex-col">
        <div className="mb-3 flex shrink-0 items-center justify-between">
          <h2 className="text-sm font-semibold">{DOCUMENT_VIEWER_TEXT.editDocument}</h2>
          <DocumentIdDisplay documentId={document.id} />
        </div>
        <FormGrid className="flex-1 min-h-0 overflow-y-auto">
          <FormField>
            <Label htmlFor="edit-title">{DOCUMENT_VIEWER_TEXT.editTitle}</Label>
            <Input
              id="edit-title"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              placeholder="My document"
            />
          </FormField>
        </FormGrid>
        <div className="mt-3 flex shrink-0 justify-end gap-2">
          <Button variant="outline" size="sm" onClick={handleCancelEdit}>
            <X className="w-4 h-4 mr-1" />
            {DOCUMENT_VIEWER_TEXT.cancel}
          </Button>
          <Button
            size="sm"
            onClick={handleSaveEdit}
            disabled={updateMutation.isPending}
          >
            <Save className="w-4 h-4 mr-1" />
            {updateMutation.isPending ? DOCUMENT_VIEWER_TEXT.saving : DOCUMENT_VIEWER_TEXT.save}
          </Button>
        </div>
      </div>
    )
  }

  const textBody = selectedPart?.body || document?.parts?.[0]?.body || DOCUMENT_VIEWER_TEXT.noDocument

  return (
    <div className="flex h-full w-full flex-col">
      {document && (
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-sm font-semibold">
            {document.title || DOCUMENT_VIEWER_TEXT.document(document.id)}
          </h2>
          <div className="flex items-center gap-2">
            <DocumentIdDisplay documentId={document.id} />
            <Button variant="ghost" size="sm" onClick={handleStartEdit}>
              <Pencil className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}

      {document && (
        <div className="mb-2 flex items-center gap-1 border-b pb-2">
          {parts.map((part) => {
            const isSelected = part.id === (selectedPart?.id ?? null)
            return (
              <div
                key={part.id}
                className={`group flex items-center gap-0.5 rounded-md px-2 py-1 text-xs transition-colors ${
                  isSelected
                    ? "bg-primary text-primary-foreground"
                    : "hover:bg-accent text-muted-foreground"
                }`}
              >
                <button
                  onClick={() => onSelectPart(part.id)}
                  className="cursor-pointer"
                >
                  {DOCUMENT_VIEWER_TEXT.partLabel(part.position)}
                </button>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => onEditPart(part)}
                  className={`ml-0.5 opacity-0 group-hover:opacity-100 ${
                    isSelected ? "hover:bg-white/20" : ""
                  }`}
                  title={DOCUMENT_VIEWER_TEXT.editPart}
                >
                  <Pencil className="h-2.5 w-2.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => setPartToDelete(part)}
                  className={`opacity-0 group-hover:opacity-100 ${
                    isSelected ? "hover:bg-white/20" : ""
                  }`}
                  title={DOCUMENT_VIEWER_TEXT.deletePart}
                >
                  <Trash2 className="h-2.5 w-2.5" />
                </Button>
              </div>
            )
          })}
          <Button variant="ghost" size="icon-xs" onClick={onAddPart}>
            <Plus className="h-3 w-3" />
          </Button>
        </div>
      )}
      {selectedPart && (
        <div className="flex items-center gap-1.5 px-1">
          <TogglePill
            label="Entities"
            active={visibleTypes.has("entity")}
            onClick={() => setVisibleTypes(toggle("entity", visibleTypes))}
          />
          <TogglePill
            label="Events"
            active={visibleTypes.has("event")}
            onClick={() => setVisibleTypes(toggle("event", visibleTypes))}
          />
          <TogglePill
            label="Relations"
            active={visibleTypes.has("relation")}
            onClick={() => setVisibleTypes(toggle("relation", visibleTypes))}
          />
        </div>
      )}

      <div
        ref={selectionRef}
        onMouseUp={onSelectionChange}
        onKeyUp={onSelectionChange}
        onTouchEnd={onSelectionChange}
        className="flex-1 min-h-0 w-full select-text overflow-auto whitespace-pre-wrap rounded-lg border bg-white p-4 text-sm leading-relaxed shadow-sm"
      >
        {partAnnotations.length > 0 && selectedPart ? (
          <SpanHighlight
            key={selectedPart.id}
            text={textBody}
            annotations={partAnnotations}
            entityTypeColors={entityTypeColors}
            entityBorderColor={entityBorderColor}
            eventBorderColor={eventBorderColor}
            relationTypeColors={relationTypeColors}
            relationBorderColor={relationBorderColor}
            entities={entities}
            events={events}
            visibleTypes={visibleTypes}
            onAnnotationClick={onAnnotationClick}
            highlightedSpanId={highlightedSpanId}
            onShowInSidebar={onShowInSidebar}
          />
        ) : (
          textBody
        )}
      </div>

      <Dialog open={!!partToDelete} onOpenChange={(open) => !open && setPartToDelete(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{DOCUMENT_VIEWER_TEXT.deletePart}</DialogTitle>
            <DialogDescription>
              {partToDelete && DOCUMENT_VIEWER_TEXT.deletePartConfirm(DOCUMENT_VIEWER_TEXT.partLabel(partToDelete.position))}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setPartToDelete(null)}>
              {DOCUMENT_VIEWER_TEXT.cancel}
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={handleDeletePart}
              disabled={deletePartMutation.isPending}
            >
              {deletePartMutation.isPending ? DOCUMENT_VIEWER_TEXT.deleting : DOCUMENT_VIEWER_TEXT.deletePart}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function DocumentIdDisplay({ documentId }: { documentId: number }) {
  return (
    <span className="text-sm text-muted-foreground">
      Document #{documentId}
    </span>
  )
}