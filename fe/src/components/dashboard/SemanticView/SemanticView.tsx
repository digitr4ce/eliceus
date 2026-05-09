import { useState } from "react"

import { FolderOpen, Loader2, Search, Settings } from "lucide-react"
import { toast } from "sonner"

import {
  useEmbeddingStatusQuery,
  useSemanticSearchMutation,
} from "@/api/knowledge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { ErrorBanner } from "@/components/ui/error-banner"
import { Input } from "@/components/ui/input"
import { SectionHeader } from "@/components/ui/section-header"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { Collection, SemanticSearchResult } from "@/types"

import { CollectionEmptyState } from "./CollectionEmptyState"
import { EmbeddingConfigDialog } from "./EmbeddingConfigDialog"
import { DocumentEmbeddingList } from "./DocumentEmbeddingList/DocumentEmbeddingList"

interface SemanticViewProps {
  collections: Collection[]
  collection: Collection | null
  onSelectCollection: (collection: Collection) => void
  onUpdateCollection: (payload: import("@/types").UpdateCollectionPayload) => Promise<void>
  isSaving: boolean
  onSelectPart: (partId: number) => void
}

export function SemanticView({
  collections,
  collection,
  onSelectCollection,
  onUpdateCollection,
  isSaving,
  onSelectPart,
}: SemanticViewProps) {
  const [configOpen, setConfigOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(true)
  const [embeddingsOpen, setEmbeddingsOpen] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [searchResults, setSearchResults] = useState<SemanticSearchResult[]>([])

  const statusQuery = useEmbeddingStatusQuery(collection?.id ?? null)
  const searchMutation = useSemanticSearchMutation()

  const handleSearch = async () => {
    if (!collection || !searchQuery.trim()) return
    try {
      const results = await searchMutation.mutateAsync({
        collectionId: collection.id,
        query: searchQuery.trim(),
      })
      setSearchResults(results)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Search failed")
    }
  }

  const handleResultClick = (result: SemanticSearchResult) => {
    onSelectPart(result.id)
  }

  const handleEmbeddingComplete = async () => {
    await statusQuery.refetch()
  }

  if (!collection) {
    return (
      <CollectionEmptyState
        collections={collections}
        onSelectCollection={onSelectCollection}
      />
    )
  }

  const status = statusQuery.data
  const hasEmbeddings = status && status.embedded > 0

  const searchError = searchMutation.error instanceof Error
    ? searchMutation.error.message
    : null

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto p-4">
      {collections.length > 1 && (
        <div className="flex items-center gap-2">
          <FolderOpen className="h-4 w-4 text-muted-foreground shrink-0" />
          <Select
            value={String(collection.id)}
            onValueChange={(v) => {
              const coll = collections.find((c) => String(c.id) === v)
              if (coll) onSelectCollection(coll)
            }}
          >
            <SelectTrigger className="h-8 text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {collections.map((coll) => (
                <SelectItem key={coll.id} value={String(coll.id)}>
                  {coll.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {searchError && (
        <ErrorBanner message={searchError} />
      )}

      <Collapsible
        open={embeddingsOpen}
        onOpenChange={setEmbeddingsOpen}
        className="flex min-h-0 flex-col"
      >
        <Card className="flex flex-col">
          <CollapsibleTrigger asChild>
            <button className="flex w-full items-center justify-between px-4 py-3 text-left transition-colors hover:bg-accent">
              <SectionHeader>Embeddings</SectionHeader>
              <svg
                className={`h-4 w-4 transition-transform ${embeddingsOpen ? "rotate-90" : ""}`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </CollapsibleTrigger>
          <CollapsibleContent className={embeddingsOpen ? "flex-1" : "flex-[0_0_auto]"}>
            <div className="px-4 pb-4">
              <div className="flex items-center gap-2 mb-3">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setConfigOpen(true)}
                >
                  <Settings className="mr-2 h-4 w-4" />
                  Configure
                </Button>
              </div>

              <DocumentEmbeddingList
                collectionId={collection.id}
                onEmbeddingComplete={handleEmbeddingComplete}
              />
            </div>
          </CollapsibleContent>
        </Card>
      </Collapsible>

      <Collapsible
        open={searchOpen}
        onOpenChange={setSearchOpen}
        className="flex min-h-0 flex-col"
      >
        <Card className="flex flex-col">
          <CollapsibleTrigger asChild>
            <button className="flex w-full items-center justify-between px-4 py-3 text-left transition-colors hover:bg-accent">
              <SectionHeader>Semantic Search</SectionHeader>
              <svg
                className={`h-4 w-4 transition-transform ${searchOpen ? "rotate-90" : ""}`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </CollapsibleTrigger>
          <CollapsibleContent className={searchOpen ? "flex-1" : "flex-[0_0_auto]"}>
            <div className="space-y-3 px-4 pb-4">
              <div className="flex gap-2">
                <Input
                  placeholder="Search by meaning..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleSearch()
                  }}
                  disabled={!hasEmbeddings}
                />
                <Button
                  size="sm"
                  onClick={handleSearch}
                  disabled={!hasEmbeddings || searchMutation.isPending || !searchQuery.trim()}
                >
                  {searchMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Search className="h-4 w-4" />
                  )}
                </Button>
              </div>

              {!hasEmbeddings && (
                <p className="text-xs text-muted-foreground">
                  Embed document parts first to enable semantic search.
                </p>
              )}

              {searchResults.length > 0 && (
                <div className="space-y-2">
                  {searchResults.map((result) => (
                    <button
                      key={result.id}
                      className="w-full rounded-md border p-3 text-left transition-colors hover:bg-accent"
                      onClick={() => handleResultClick(result)}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-muted-foreground">
                          Similarity: {(result.similarity * 100).toFixed(1)}%
                        </span>
                      </div>
                      <div className="rounded-md border bg-muted px-3 py-2 text-xs text-muted-foreground">
                        {result.body.length > 200
                          ? result.body.slice(0, 200) + "..."
                          : result.body}
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {hasEmbeddings && searchResults.length === 0 && searchMutation.isIdle && (
                <p className="text-xs text-muted-foreground text-center py-4">
                  Enter a search query to find similar document parts.
                </p>
              )}

              {hasEmbeddings && searchResults.length === 0 && !searchMutation.isIdle && (
                <p className="text-xs text-muted-foreground text-center py-4">
                  No matches found. Try a different search query.
                </p>
              )}
            </div>
          </CollapsibleContent>
        </Card>
      </Collapsible>

      <EmbeddingConfigDialog
        open={configOpen}
        onOpenChange={setConfigOpen}
        collection={collection}
        onSave={onUpdateCollection}
        isSaving={isSaving}
      />
    </div>
  )
}
