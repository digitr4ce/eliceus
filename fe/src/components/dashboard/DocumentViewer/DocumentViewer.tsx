import { useState, type RefObject } from "react"

import { Pencil, Save, X } from "lucide-react"
import { toast } from "sonner"

import { useUpdateDocumentMutation } from "@/api/knowledge"
import { AppError } from "@/api/errors"
import { Button } from "@/components/ui/button"
import { FormField, FormGrid } from "@/components/ui/form-field"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import type { Document } from "@/types"

type DocumentViewerProps = {
  document: Document | null
  selectionRef: RefObject<HTMLDivElement | null>
  onSelectionChange: () => void
  onDocumentUpdated: (updatedDoc: Document) => void
}

export function DocumentViewer({
  document,
  selectionRef,
  onSelectionChange,
  onDocumentUpdated,
}: DocumentViewerProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [editTitle, setEditTitle] = useState("")
  const [editBody, setEditBody] = useState("")
  const updateMutation = useUpdateDocumentMutation()

  const handleStartEdit = () => {
    if (!document) return
    setEditTitle(document.title ?? "")
    setEditBody(document.body)
    setIsEditing(true)
  }

  const handleCancelEdit = () => {
    setIsEditing(false)
    setEditTitle("")
    setEditBody("")
  }

  const handleSaveEdit = async () => {
    if (!document || !editBody) return
    try {
      const updatedDoc = await updateMutation.mutateAsync({
        id: document.id,
        payload: {
          title: editTitle || null,
          body: editBody,
        },
      })
      setIsEditing(false)
      setEditTitle("")
      setEditBody("")
      onDocumentUpdated(updatedDoc)
    } catch (error: unknown) {
      console.error(error)
      toast.error("Failed to save document", {
        description: AppError.fromUnknown(error).message,
      })
    }
  }

  if (isEditing && document) {
    return (
      <div className="flex h-full w-full flex-col">
        <div className="mb-3 flex shrink-0 items-center justify-between">
          <h2 className="text-sm font-semibold">Edit Document</h2>
          <DocumentIdDisplay documentId={document.id} />
        </div>
        <FormGrid className="flex-1 min-h-0 overflow-y-auto">
          <FormField>
            <Label htmlFor="edit-title">Title (optional)</Label>
            <Input
              id="edit-title"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              placeholder="My document"
            />
          </FormField>
          <FormField className="flex-1">
            <Label htmlFor="edit-body">Body</Label>
            <Textarea
              id="edit-body"
              value={editBody}
              onChange={(e) => setEditBody(e.target.value)}
              placeholder="Edit the document text..."
              className="min-h-[200px] flex-1"
            />
          </FormField>
        </FormGrid>
        <div className="mt-3 flex shrink-0 justify-end gap-2">
          <Button variant="outline" size="sm" onClick={handleCancelEdit}>
            <X className="w-4 h-4 mr-1" />
            Cancel
          </Button>
          <Button
            size="sm"
            onClick={handleSaveEdit}
            disabled={!editBody || updateMutation.isPending}
          >
            <Save className="w-4 h-4 mr-1" />
            {updateMutation.isPending ? "Saving..." : "Save"}
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-full w-full flex-col">
      {document && (
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold">
            {document.title || `Document #${document.id}`}
          </h2>
          <div className="flex items-center gap-2">
            <DocumentIdDisplay documentId={document.id} />
            <Button variant="ghost" size="sm" onClick={handleStartEdit}>
              <Pencil className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}
      <div
        ref={selectionRef}
        onMouseUp={onSelectionChange}
        onKeyUp={onSelectionChange}
        onTouchEnd={onSelectionChange}
        className="flex-1 min-h-0 w-full select-text overflow-auto whitespace-pre-wrap rounded-lg border bg-white p-4 text-sm leading-relaxed shadow-sm"
      >
        {document?.body || "Select or create a document to begin annotating."}
      </div>
    </div>
  )
}

// Extracted component for document ID display
function DocumentIdDisplay({ documentId }: { documentId: number }) {
  return (
    <span className="text-sm text-muted-foreground">
      Document #{documentId}
    </span>
  )
}