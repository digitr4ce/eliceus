import { CheckSquare, Loader2, Sparkles, Square } from "lucide-react"

import { Button } from "@/components/ui/button"
import type { DocumentEmbeddingStatus } from "@/types"

interface DocRowProps {
  doc: DocumentEmbeddingStatus
  onEmbed: (doc: DocumentEmbeddingStatus) => void
  isPending: boolean
  showIcon?: boolean
}

export function DocRow({ doc, onEmbed, isPending, showIcon = true }: DocRowProps) {
  const isComplete = doc.embedded_parts >= doc.total_parts && doc.total_parts > 0
  const hasNoParts = doc.total_parts === 0

  return (
    <div className="flex items-center gap-2 px-1 py-1 rounded-md hover:bg-accent/50">
      {showIcon && (
        isComplete ? (
          <CheckSquare className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        ) : (
          <Square className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        )
      )}
      <div className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">
          {doc.document_title || `Document ${doc.document_id}`}
        </span>
      </div>
      <span className="shrink-0 text-xs text-muted-foreground">
        {doc.embedded_parts}/{doc.total_parts}
      </span>
      {!isComplete && !hasNoParts && (
        <Button
          size="icon-xs"
          variant="ghost"
          onClick={() => onEmbed(doc)}
          disabled={isPending}
          className="shrink-0 h-6 w-6"
        >
          {isPending ? (
            <Loader2 className="h-3 w-3 animate-spin" />
          ) : (
            <Sparkles className="h-3 w-3" />
          )}
        </Button>
      )}
    </div>
  )
}
