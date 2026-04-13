import { FolderOpen, Plus, FileText } from "lucide-react"

import { Button } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"
import type { Collection, Document } from "@/types"
import { COLLECTION_PANEL_TEXT } from "./constants"

type CollectionPanelProps = {
  collections: Collection[]
  selectedCollectionId: number | null
  selectedDocumentId: number | null
  documents: Document[]
  onSelectCollection: (collection: Collection) => void
  onSelectDocument: (doc: Document) => void
  onCreateCollection: () => void
  onUploadDocument: () => void
}

// TODO: Personally, not a an of the class bloat. Find a way to reduce it.
export function CollectionPanel({
  collections,
  selectedCollectionId,
  selectedDocumentId,
  documents,
  onSelectCollection,
  onSelectDocument,
  onCreateCollection,
  onUploadDocument,
}: CollectionPanelProps) {
  return (
    <div className="flex h-full flex-col">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold">{COLLECTION_PANEL_TEXT.collections}</h2>
        <Button variant="ghost" size="icon-xs" onClick={onCreateCollection}>
          <Plus className="h-4 w-4" />
        </Button>
      </div>
      <div className="space-y-1 overflow-y-auto pr-1">
        {collections.length === 0 && (
          <EmptyState>{COLLECTION_PANEL_TEXT.noCollections}</EmptyState>
        )}
        {collections.map((coll) => (
          <div key={coll.id}>
            <button
              onClick={() => onSelectCollection(coll)}
              className={`flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-xs transition-colors ${
                coll.id === selectedCollectionId
                  ? "border border-primary bg-primary/10 text-primary"
                  : "border border-transparent hover:bg-accent/50"
              }`}
            >
              <FolderOpen className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              <span className="truncate font-medium">{coll.title}</span>
            </button>
            {coll.id === selectedCollectionId && (
              <div className="ml-4 mt-1 space-y-1">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-muted-foreground">{COLLECTION_PANEL_TEXT.documents}</span>
                  <Button variant="ghost" size="icon-xs" onClick={onUploadDocument}>
                    <Plus className="h-3 w-3" />
                  </Button>
                </div>
                {documents.length === 0 && (
                  <EmptyState>{COLLECTION_PANEL_TEXT.noDocuments}</EmptyState>
                )}
                {documents.map((doc) => (
                  <button
                    key={doc.id}
                    onClick={() => onSelectDocument(doc)}
                    className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs transition-colors ${
                      doc.id === selectedDocumentId
                        ? "border border-primary bg-primary/10 text-primary"
                        : "border border-transparent hover:bg-accent/50"
                    }`}
                  >
                    <FileText className="h-3 w-3 shrink-0 text-muted-foreground" />
                    <span className="truncate font-medium">
                      {doc.title || `Document #${doc.id}`}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
