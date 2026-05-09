import { useState } from "react"

import { Loader2, Sparkles } from "lucide-react"
import { toast } from "sonner"

import {
  useDocumentEmbeddingStatusQuery,
  useGenerateEmbeddingsMutation,
  usePartEmbeddingStatusQuery,
} from "@/api/knowledge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { EmptyState } from "@/components/ui/empty-state"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { DocumentEmbeddingStatus } from "@/types"

import { DocRow } from "./DocRow"
import { DocumentSelect } from "./DocumentSelect"
import { PartRow } from "./PartRow"
import type { Scope } from "./constants"

interface DocumentEmbeddingListProps {
  collectionId: number
  onEmbeddingComplete: () => void
}

export function DocumentEmbeddingList({
  collectionId,
  onEmbeddingComplete,
}: DocumentEmbeddingListProps) {
  const [scope, setScope] = useState<Scope>("all")
  const [selectedDocId, setSelectedDocId] = useState<number | null>(null)
  const [selectedPartIds, setSelectedPartIds] = useState<Set<number>>(new Set())

  const docsQuery = useDocumentEmbeddingStatusQuery(collectionId)
  const partsQuery = usePartEmbeddingStatusQuery(collectionId, selectedDocId)
  const generateMutation = useGenerateEmbeddingsMutation()

  const documents = docsQuery.data ?? []
  const parts = partsQuery.data ?? []
  const partsLoading = partsQuery.isLoading

  const totalParts = documents.reduce((sum, d) => sum + d.total_parts, 0)
  const embeddedParts = documents.reduce((sum, d) => sum + d.embedded_parts, 0)

  const unembeddedPartsInDoc = parts.filter((p) => !p.is_embedded).length
  const erroredParts = parts.filter((p) => p.embedding_error !== null)

  const handleEmbedAll = async () => {
    try {
      const result = await generateMutation.mutateAsync({
        collectionId,
        documentIds: null,
      })
      toast.success(`Generated embeddings for ${result.processed} document parts`)
      await docsQuery.refetch()
      onEmbeddingComplete()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to generate embeddings")
    }
  }

  const handleEmbedDocById = async (doc: DocumentEmbeddingStatus) => {
    try {
      const result = await generateMutation.mutateAsync({
        collectionId,
        documentIds: [doc.document_id],
      })
      toast.success(`Generated embeddings for ${result.processed} parts in "${doc.document_title}"`)
      await docsQuery.refetch()
      onEmbeddingComplete()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to generate embeddings")
    }
  }

  const handleEmbedDoc = async () => {
    if (!selectedDocId) return
    try {
      const result = await generateMutation.mutateAsync({
        collectionId,
        documentIds: [selectedDocId],
      })
      toast.success(`Generated embeddings for ${result.processed} parts`)
      await docsQuery.refetch()
      await partsQuery.refetch()
      onEmbeddingComplete()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to generate embeddings")
    }
  }

  const handleEmbedSelectedParts = async () => {
    if (selectedPartIds.size === 0) return
    try {
      const result = await generateMutation.mutateAsync({
        collectionId,
        partIds: [...selectedPartIds],
      })
      toast.success(`Generated embeddings for ${result.processed} part${result.processed !== 1 ? "s" : ""}`)
      await docsQuery.refetch()
      await partsQuery.refetch()
      setSelectedPartIds(new Set())
      onEmbeddingComplete()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to generate embeddings")
    }
  }

  const handleRetryErroredParts = async () => {
    if (erroredParts.length === 0) return
    try {
      const result = await generateMutation.mutateAsync({
        collectionId,
        partIds: erroredParts.map((p) => p.part_id),
      })
      toast.success(`Retried embeddings for ${result.processed} part${result.processed !== 1 ? "s" : ""}`)
      await docsQuery.refetch()
      await partsQuery.refetch()
      onEmbeddingComplete()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to retry embeddings")
    }
  }

  const handleToggleAllParts = () => {
    const unembedded = parts.filter((p) => !p.is_embedded)
    if (selectedPartIds.size === unembedded.length && unembedded.length > 0) {
      setSelectedPartIds(new Set())
    } else {
      setSelectedPartIds(new Set(unembedded.map((p) => p.part_id)))
    }
  }

  const handleTogglePart = (partId: number) => {
    setSelectedPartIds((prev) => {
      const next = new Set(prev)
      if (next.has(partId)) {
        next.delete(partId)
      } else {
        next.add(partId)
      }
      return next
    })
  }

  const unembeddedInDoc = parts.filter((p) => !p.is_embedded)
  const allPartsSelected =
    unembeddedInDoc.length > 0 &&
    unembeddedInDoc.every((p) => selectedPartIds.has(p.part_id))

  const handleScopeChange = (v: string) => {
    setScope(v as Scope)
    setSelectedDocId(null)
    setSelectedPartIds(new Set())
  }

  const handleDocSelect = (docId: number | null) => {
    setSelectedDocId(docId)
    setSelectedPartIds(new Set())
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <span className="text-xs text-muted-foreground">Scope:</span>
        <Select value={scope} onValueChange={handleScopeChange}>
          <SelectTrigger className="h-7 w-[180px] text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All documents</SelectItem>
            <SelectItem value="document">Specific document</SelectItem>
            <SelectItem value="part">Specific part</SelectItem>
            <SelectItem value="errors">Errors</SelectItem>
          </SelectContent>
        </Select>
        <span className="ml-auto text-xs text-muted-foreground">
          {embeddedParts} of {totalParts} parts embedded
        </span>
      </div>

      {scope === "all" && (
        <div className="space-y-1">
          <div className="max-h-[240px] overflow-y-auto space-y-1">
            {documents.map((doc) => (
              <DocRow key={doc.document_id} doc={doc} onEmbed={handleEmbedDocById} isPending={generateMutation.isPending} showIcon={false} />
            ))}
          </div>

          {documents.length === 0 && !docsQuery.isLoading && (
            <EmptyState className="text-center py-4">No documents in this collection.</EmptyState>
          )}

          {totalParts - embeddedParts > 0 && (
            <Button
              size="sm"
              className="w-full"
              onClick={handleEmbedAll}
              disabled={generateMutation.isPending}
            >
              {generateMutation.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="mr-2 h-4 w-4" />
              )}
              Embed {totalParts - embeddedParts} part{totalParts - embeddedParts !== 1 ? "s" : ""}
            </Button>
          )}
        </div>
      )}

      {scope === "document" && (
        <div className="space-y-3">
          <DocumentSelect
            documents={documents}
            value={selectedDocId}
            onChange={handleDocSelect}
            showCounts
          />

          {selectedDocId && (
            <>
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>{unembeddedPartsInDoc} part{unembeddedPartsInDoc !== 1 ? "s" : ""} need embedding</span>
              </div>

              {unembeddedPartsInDoc > 0 && (
                <Button
                  size="sm"
                  className="w-full"
                  onClick={handleEmbedDoc}
                  disabled={generateMutation.isPending}
                >
                  {generateMutation.isPending ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Sparkles className="mr-2 h-4 w-4" />
                  )}
                  Embed {unembeddedPartsInDoc} part{unembeddedPartsInDoc !== 1 ? "s" : ""}
                </Button>
              )}
            </>
          )}
        </div>
      )}

      {scope === "part" && (
        <div className="space-y-3">
          <DocumentSelect
            documents={documents}
            value={selectedDocId}
            onChange={handleDocSelect}
          />

          {selectedDocId && (
            <>
              {partsLoading && (
                <div className="flex items-center justify-center py-4">
                  <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                </div>
              )}

              {!partsLoading && parts.length > 0 && (
                <div className="space-y-1">
                  {unembeddedInDoc.length > 1 && (
                    <div className="flex items-center gap-2 px-1">
                      <Checkbox
                        checked={allPartsSelected}
                        onChange={handleToggleAllParts}
                        className="h-3.5 w-3.5"
                      />
                      <span className="text-xs text-muted-foreground">
                        Select all ({selectedPartIds.size}/{unembeddedInDoc.length})
                      </span>
                    </div>
                  )}

                  <div className="max-h-[200px] overflow-y-auto space-y-1">
                    {parts.map((part) => (
                      <PartRow
                        key={part.part_id}
                        part={part}
                        isSelected={selectedPartIds.has(part.part_id)}
                        onToggle={handleTogglePart}
                        showCheckbox={unembeddedInDoc.length > 1}
                      />
                    ))}
                  </div>

                  {selectedPartIds.size > 0 && (
                    <Button
                      size="sm"
                      className="w-full"
                      onClick={handleEmbedSelectedParts}
                      disabled={generateMutation.isPending}
                    >
                      {generateMutation.isPending ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <Sparkles className="mr-2 h-4 w-4" />
                      )}
                      Embed {selectedPartIds.size} part{selectedPartIds.size !== 1 ? "s" : ""}
                    </Button>
                  )}
                </div>
              )}

              {!partsLoading && parts.length === 0 && (
                <EmptyState className="text-center py-4">No parts in this document.</EmptyState>
              )}
            </>
          )}
        </div>
      )}

      {scope === "errors" && (
        <div className="space-y-3">
          <DocumentSelect
            documents={documents}
            value={selectedDocId}
            onChange={handleDocSelect}
          />

          {selectedDocId && (
            <>
              {partsLoading && (
                <div className="flex items-center justify-center py-4">
                  <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                </div>
              )}

              {!partsLoading && erroredParts.length > 0 && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
                    <span>{erroredParts.length} part{erroredParts.length !== 1 ? "s" : ""} with errors</span>
                  </div>

                  <div className="max-h-[200px] overflow-y-auto space-y-1">
                    {erroredParts.map((part) => (
                      <PartRow
                        key={part.part_id}
                        part={part}
                        isSelected={selectedPartIds.has(part.part_id)}
                        onToggle={handleTogglePart}
                        showCheckbox={erroredParts.length > 1}
                      />
                    ))}
                  </div>

                  {erroredParts.length > 0 && (
                    <Button
                      size="sm"
                      className="w-full"
                      onClick={handleRetryErroredParts}
                      disabled={generateMutation.isPending}
                    >
                      {generateMutation.isPending ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <Sparkles className="mr-2 h-4 w-4" />
                      )}
                      Retry {erroredParts.length} part{erroredParts.length !== 1 ? "s" : ""}
                    </Button>
                  )}
                </div>
              )}

              {!partsLoading && erroredParts.length === 0 && (
                <EmptyState className="text-center py-4">No errors in this document.</EmptyState>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}
