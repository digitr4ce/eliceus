import { FolderOpen } from "lucide-react"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { Collection } from "@/types"

interface CollectionEmptyStateProps {
  collections: Collection[]
  onSelectCollection: (collection: Collection) => void
}

export function CollectionEmptyState({
  collections,
  onSelectCollection,
}: CollectionEmptyStateProps) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 p-8">
      <FolderOpen className="h-10 w-10 text-muted-foreground/50" />
      <div className="text-center">
        <h3 className="text-sm font-medium mb-1">Select a collection</h3>
        <p className="text-xs text-muted-foreground mb-4">
          Choose a collection to use semantic search and embeddings.
        </p>
        {collections.length > 0 && (
          <Select
            value=""
            onValueChange={(v) => {
              const coll = collections.find((c) => String(c.id) === v)
              if (coll) onSelectCollection(coll)
            }}
          >
            <SelectTrigger className="w-[240px]">
              <SelectValue placeholder="Choose a collection..." />
            </SelectTrigger>
            <SelectContent>
              {collections.map((coll) => (
                <SelectItem key={coll.id} value={String(coll.id)}>
                  {coll.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>
    </div>
  )
}
