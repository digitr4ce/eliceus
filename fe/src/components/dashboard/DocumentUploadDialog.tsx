import { useState } from "react"

import { AppError } from "@/api/errors"
import { useCreateDocumentMutation } from "@/api/knowledge"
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
import { Textarea } from "@/components/ui/textarea"

type DocumentUploadDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onDocumentCreated: () => void
}

export function DocumentUploadDialog({
  open,
  onOpenChange,
  onDocumentCreated,
}: DocumentUploadDialogProps) {
  const [title, setTitle] = useState("")
  const [body, setBody] = useState("")
  const createMutation = useCreateDocumentMutation()

  const handleSubmit = async () => {
    if (!body) return
    try {
      await createMutation.mutateAsync({
        title: title || null,
        body,
      })
      onDocumentCreated()
      setTitle("")
      setBody("")
      onOpenChange(false)
    } catch (error: unknown) {
      console.error(AppError.fromUnknown(error).message)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Upload Document</DialogTitle>
          <DialogDescription>
            Create a new document to annotate.
          </DialogDescription>
        </DialogHeader>
        <FormGrid>
          <FormField>
            <Label htmlFor="upload-title">Title (optional)</Label>
            <Input
              id="upload-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="My document"
            />
          </FormField>
          <FormField>
            <Label htmlFor="upload-body">Body</Label>
            <Textarea
              id="upload-body"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Paste or type the text you want to annotate..."
              className="min-h-[200px]"
            />
          </FormField>
        </FormGrid>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={!body || createMutation.isPending}
          >
            {createMutation.isPending ? "Creating..." : "Create Document"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
