import { useState } from "react"

import { toast } from "sonner"

import { AppError } from "@/api/errors"
import { useCreateDocumentMutation, useUploadDocumentMutation } from "@/api/knowledge"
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
  collectionId: number | null
}

type TabMode = "write" | "upload"

export function DocumentUploadDialog({
  open,
  onOpenChange,
  onDocumentCreated,
  collectionId,
}: DocumentUploadDialogProps) {
  const [mode, setMode] = useState<TabMode>("write")
  const [title, setTitle] = useState("")
  const [body, setBody] = useState("")
  const [file, setFile] = useState<File | null>(null)
  const createMutation = useCreateDocumentMutation()
  const uploadMutation = useUploadDocumentMutation()

  const resetForm = () => {
    setTitle("")
    setBody("")
    setFile(null)
    setMode("write")
  }

  const handleWriteSubmit = async () => {
    if (!body || !collectionId) return
    try {
      await createMutation.mutateAsync({
        title: title || null,
        body,
        collection_id: collectionId,
      })
      resetForm()
      onDocumentCreated()
      onOpenChange(false)
    } catch (error: unknown) {
      console.error(AppError.fromUnknown(error).message)
      toast.error("Failed to create document", {
        description: AppError.fromUnknown(error).message,
      })
    }
  }

  const handleUploadSubmit = async () => {
    if (!file || !collectionId) return
    try {
      await uploadMutation.mutateAsync({ file, collectionId })
      resetForm()
      onDocumentCreated()
      onOpenChange(false)
    } catch (error: unknown) {
      console.error(AppError.fromUnknown(error).message)
      toast.error("Failed to upload document", {
        description: AppError.fromUnknown(error).message,
      })
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0] ?? null
    setFile(selected)
    if (selected && !title) {
      setTitle(selected.name.replace(/\.[^.]+$/, ""))
    }
  }

  const handleOpenChange = (open: boolean) => {
    if (!open) resetForm()
    onOpenChange(open)
  }

  const isPending = createMutation.isPending || uploadMutation.isPending
  const canWriteSubmit = !!body && !!collectionId && !isPending
  const canUploadSubmit = !!file && !!collectionId && !isPending

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Document</DialogTitle>
          <DialogDescription>
            Create a new document to annotate.
          </DialogDescription>
        </DialogHeader>

        <div className="flex gap-1 border-b">
          <button
            type="button"
            className={`px-3 py-2 text-sm font-medium border-b-2 transition-colors ${
              mode === "write"
                ? "border-foreground text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
            onClick={() => setMode("write")}
          >
            Write
          </button>
          <button
            type="button"
            className={`px-3 py-2 text-sm font-medium border-b-2 transition-colors ${
              mode === "upload"
                ? "border-foreground text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
            onClick={() => setMode("upload")}
          >
            Upload
          </button>
        </div>

        {mode === "write" && (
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
        )}

        {mode === "upload" && (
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
              <Label htmlFor="upload-file">File</Label>
              <Input
                id="upload-file"
                type="file"
                accept=".txt,.md,.markdown,.html,.htm"
                onChange={handleFileChange}
                className="cursor-pointer"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Supported: .txt, .md, .html
              </p>
            </FormField>
          </FormGrid>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => handleOpenChange(false)}>
            Cancel
          </Button>
          {mode === "write" ? (
            <Button
              onClick={handleWriteSubmit}
              disabled={!canWriteSubmit}
            >
              {createMutation.isPending ? "Creating..." : "Create Document"}
            </Button>
          ) : (
            <Button
              onClick={handleUploadSubmit}
              disabled={!canUploadSubmit}
            >
              {uploadMutation.isPending ? "Uploading..." : "Upload Document"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}