import { FileText, Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"
import type { Document } from "@/types"

type DocumentPanelProps = {
  documents: Document[]
  selectedId: number | null
  onSelect: (doc: Document) => void
  onUpload: () => void
}

export function DocumentPanel({
  documents,
  selectedId,
  onSelect,
  onUpload,
}: DocumentPanelProps) {
  return (
    <div className="flex h-full flex-col">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold">Documents</h2>
        <Button variant="ghost" size="icon-xs" onClick={onUpload}>
          <Plus className="h-4 w-4" />
        </Button>
      </div>
      <div className="flex-1 space-y-1 overflow-y-auto pr-1">
        {documents.length === 0 && (
          <EmptyState>No documents yet.</EmptyState>
        )}
        {documents.map((doc) => (
          <button
            key={doc.id}
            onClick={() => onSelect(doc)}
            className={`flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-xs transition-colors ${
              doc.id === selectedId
                ? "border border-primary bg-primary/10 text-primary"
                : "border border-transparent hover:bg-accent/50"
            }`}
          >
            <FileText className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            <div className="min-w-0">
              <div className="truncate font-medium">
                {doc.title || `Document #${doc.id}`}
              </div>
              <div className="truncate text-muted-foreground">
                {doc.body.slice(0, 50)}
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}
