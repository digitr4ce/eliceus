import { FolderOpen, Plus, FileText, File } from "lucide-react"

import { Button } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"
import type { Collection, Document, DocumentPart } from "@/types"
import { COLLECTION_PANEL_TEXT } from "./constants"

type CollectionPanelProps = {
  collections: Collection[]
  selectedCollectionId: number | null
  selectedDocumentId: number | null
  selectedPartId: number | null
  documents: Document[]
  documentParts: DocumentPart[]
  onSelectCollection: (collection: Collection) => void
  onSelectDocument: (doc: Document) => void
  onSelectPart: (partId: number) => void
  onCreateCollection: () => void
  onUploadDocument: () => void
  onAddPart: () => void
}

// TODO: Personally, not a fan of the class bloat. Find a way to reduce it.
export function CollectionPanel({
  collections,
  selectedCollectionId,
  selectedDocumentId,
  selectedPartId,
  documents,
  documentParts,
  onSelectCollection,
  onSelectDocument,
  onSelectPart,
  onCreateCollection,
  onUploadDocument,
  onAddPart,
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
            <Button
              variant="nav"
              size="nav-lg"
              data-selected={coll.id === selectedCollectionId}
              onClick={() => onSelectCollection(coll)}
            >
              <FolderOpen className="h-3.5 w-3.5" />
              <span className="truncate font-medium">{coll.title}</span>
            </Button>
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
                {documents.map((doc) => {
                  const isSelectedDoc = doc.id === selectedDocumentId
                  const parts = isSelectedDoc ? documentParts : []
                  return (
                    <div key={doc.id}>
                      <Button
                        variant="nav"
                        size="nav-md"
                        data-selected={isSelectedDoc}
                        onClick={() => onSelectDocument(doc)}
                      >
                        <FileText className="h-3 w-3" />
                        <span className="truncate font-medium">
                          {doc.title || `Document #${doc.id}`}
                        </span>
                      </Button>
                      {isSelectedDoc && (
                        <div className="ml-4 mt-1 space-y-1">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-[10px] text-muted-foreground">{COLLECTION_PANEL_TEXT.parts}</span>
                            <Button variant="ghost" size="icon-xs" onClick={onAddPart}>
                              <Plus className="h-2.5 w-2.5" />
                            </Button>
                          </div>
                          {parts.length === 0 && (
                            <EmptyState>{COLLECTION_PANEL_TEXT.noParts}</EmptyState>
                          )}
                          {parts.map((part) => (
                            <Button
                              variant="nav"
                              size="nav-sm"
                              data-selected={part.id === selectedPartId}
                              onClick={() => onSelectPart(part.id)}
                            >
                              <File className="h-2.5 w-2.5" />
                              <span className="truncate">
                                {COLLECTION_PANEL_TEXT.partLabel(part.position)}
                              </span>
                            </Button>
                          ))}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
