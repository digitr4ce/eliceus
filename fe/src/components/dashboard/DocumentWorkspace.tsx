import { useState, type RefObject } from "react"

import { AppError } from "@/api/errors"
import {
  useCreateDocumentMutation,
  useGetDocumentMutation,
} from "@/api/knowledge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import type { Document } from "@/types"

type DocumentWorkspaceProps = {
  document: Document | null
  selectionRef: RefObject<HTMLDivElement | null>
  selectionSummary: string
  onSelectionChange: () => void
  onDocumentReady: (document: Document) => Promise<void>
  onStatus: (status: string | null) => void
}

export function DocumentWorkspace({
  document,
  selectionRef,
  selectionSummary,
  onSelectionChange,
  onDocumentReady,
  onStatus,
}: DocumentWorkspaceProps) {
  const [documentTitle, setDocumentTitle] = useState("")
  const [documentBody, setDocumentBody] = useState("")
  const [documentIdInput, setDocumentIdInput] = useState("")
  const createDocumentMutation = useCreateDocumentMutation()
  const loadDocumentMutation = useGetDocumentMutation()

  return (
    <Card className="border-foreground/10">
      <CardHeader>
        <CardTitle>Document Workspace</CardTitle>
        <CardDescription>
          Create or load a document, then select any text to start annotating.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid gap-3">
          <Label htmlFor="doc-title">Title</Label>
          <Input
            id="doc-title"
            value={documentTitle}
            onChange={(event) => setDocumentTitle(event.target.value)}
            placeholder="Eliceus demo doc"
          />
          <Label htmlFor="doc-body">Body</Label>
          <textarea
            id="doc-body"
            className="min-h-[160px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm"
            value={documentBody}
            onChange={(event) => setDocumentBody(event.target.value)}
            placeholder="Paste or type the text you want to annotate..."
          />
          <div className="flex flex-wrap gap-2">
            <Button
              onClick={async () => {
                onStatus(null)
                try {
                  const created = await createDocumentMutation.mutateAsync({
                    title: documentTitle || null,
                    body: documentBody,
                  })
                  await onDocumentReady(created)
                  onStatus("Document created.")
                } catch (error: unknown) {
                  onStatus(AppError.fromUnknown(error).message)
                }
              }}
              disabled={!documentBody || createDocumentMutation.isPending}
            >
              Create Document
            </Button>
            <Button
              variant="secondary"
              onClick={async () => {
                if (!documentIdInput) return
                onStatus(null)
                try {
                  const loaded = await loadDocumentMutation.mutateAsync(
                    Number.parseInt(documentIdInput, 10),
                  )
                  await onDocumentReady(loaded)
                  onStatus("Document loaded.")
                } catch (error: unknown) {
                  onStatus(AppError.fromUnknown(error).message)
                }
              }}
              disabled={!documentIdInput || loadDocumentMutation.isPending}
            >
              Load by ID
            </Button>
            <Input
              value={documentIdInput}
              onChange={(event) => setDocumentIdInput(event.target.value)}
              placeholder="Document ID"
              className="max-w-[160px]"
            />
          </div>
        </div>

        <Separator />

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-medium">Text</h3>
              <p className="text-sm text-muted-foreground">
                Highlight any word or span to annotate it.
              </p>
            </div>
            {document && (
              <div className="text-xs text-muted-foreground">Document #{document.id}</div>
            )}
          </div>
          <div
            ref={selectionRef}
            onMouseUp={onSelectionChange}
            onKeyUp={onSelectionChange}
            onTouchEnd={onSelectionChange}
            className="min-h-[220px] whitespace-pre-wrap rounded-lg border border-dashed border-foreground/20 bg-white/70 p-4 text-sm leading-relaxed shadow-sm backdrop-blur"
          >
            {document?.body || "Load or create a document to begin annotating."}
          </div>
          <div className="rounded-md border border-foreground/10 bg-white/70 px-4 py-3 text-sm text-muted-foreground shadow-sm">
            Selection: {selectionSummary}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
