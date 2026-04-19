import { useState, type RefObject } from "react"

import { Pencil, Save, X, Plus } from "lucide-react"
import { toast } from "sonner"

import { useUpdateDocumentMutation, useCreateDocumentPartMutation } from "@/api/knowledge"
import { AppError } from "@/api/errors"
import { Button } from "@/components/ui/button"
import { FormField, FormGrid } from "@/components/ui/form-field"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { SpanHighlight } from "@/components/dashboard/SpanHighlight/SpanHighlight"
import type { Annotation, DocumentWithParts, Entity } from "@/types"
import { DOCUMENT_VIEWER_TEXT } from "./constants"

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
  entities: Entity[]
  onAnnotationClick?: (annotation: Annotation) => void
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
  entities,
  onAnnotationClick,
}: DocumentViewerProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [editTitle, setEditTitle] = useState("")
  const updateMutation = useUpdateDocumentMutation()
  const createPartMutation = useCreateDocumentPartMutation()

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

  const handleAddPart = async () => {
    if (!document) return
    try {
      await createPartMutation.mutateAsync({
        documentId: document.id,
        payload: { body: "" },
      })
    } catch (error: unknown) {
      console.error(error)
      toast.error("Failed to add part", {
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

      {parts.length > 1 && (
        <div className="mb-2 flex items-center gap-1 border-b pb-2">
          {parts.map((part) => (
            <button
              key={part.id}
              onClick={() => onSelectPart(part.id)}
              className={`rounded-md px-2 py-1 text-xs transition-colors ${
                part.id === (selectedPart?.id ?? null)
                  ? "bg-primary text-primary-foreground"
                  : "hover:bg-accent text-muted-foreground"
              }`}
            >
              {DOCUMENT_VIEWER_TEXT.partLabel(part.position)}
            </button>
          ))}
          <Button variant="ghost" size="icon-xs" onClick={handleAddPart}>
            <Plus className="h-3 w-3" />
          </Button>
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
            text={textBody}
            annotations={partAnnotations}
            entityTypeColors={entityTypeColors}
            entityBorderColor={entityBorderColor}
            eventBorderColor={eventBorderColor}
            entities={entities}
            onAnnotationClick={onAnnotationClick}
          />
        ) : (
          textBody
        )}
      </div>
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