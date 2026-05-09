import { AlertCircle, CheckSquare, Sparkles, Square } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import type { PartEmbeddingStatus } from "@/types"

interface PartRowProps {
  part: PartEmbeddingStatus
  isSelected: boolean
  onToggle: (partId: number) => void
  showCheckbox: boolean
}

export function PartRow({ part, isSelected, onToggle, showCheckbox }: PartRowProps) {
  return (
    <div className="flex items-center gap-2 px-1 py-1 rounded-md hover:bg-accent/50">
      {part.is_embedded ? (
        <CheckSquare className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
      ) : showCheckbox ? (
        <Checkbox
          checked={isSelected}
          onChange={() => onToggle(part.part_id)}
          className="h-3.5 w-3.5"
        />
      ) : (
        <Square className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
      )}
      <div className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">
          Part {part.position + 1}
        </span>
      </div>
      <span className="shrink-0 max-w-[100px] text-xs text-muted-foreground truncate">
        {part.body_preview.length > 60
          ? part.body_preview.slice(0, 60) + "..."
          : part.body_preview}
      </span>
      {part.embedding_error && (
        <span
          className="shrink-0 text-destructive"
          title={part.embedding_error}
        >
          <AlertCircle className="h-3.5 w-3.5" />
        </span>
      )}
      {!part.is_embedded && !showCheckbox && (
        <Button
          size="icon-xs"
          variant="ghost"
          onClick={() => onToggle(part.part_id)}
          className="shrink-0 h-6 w-6"
        >
          <Sparkles className="h-3 w-3" />
        </Button>
      )}
    </div>
  )
}
