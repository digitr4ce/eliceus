import type { Annotation } from "@/types"
import { Badge } from "@/components/ui/badge"
import { X } from "lucide-react"

type EventHoverPanelProps = {
  annotation: Annotation
  color: string
  onClose: () => void
}

export function EventHoverPanel({ annotation, color, onClose }: EventHoverPanelProps) {
  const node = annotation.event
  if (!node) return null

  return (
    <div className="space-y-2.5">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className="inline-block h-2.5 w-2.5 rounded-full shrink-0"
            style={{ backgroundColor: color }}
          />
          <span className="font-medium text-sm">{node.label}</span>
        </div>
        <button
          className="text-muted-foreground hover:text-foreground transition-colors shrink-0"
          title="Close"
          onClick={onClose}
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      {node.type && (
        <Badge
          className="text-[10px]"
          style={{ backgroundColor: `${color}30`, color }}
        >
          {node.type}
        </Badge>
      )}
      <div className="text-xs text-muted-foreground">
        &ldquo;{annotation.text}&rdquo;{" "}
        <span className="text-muted-foreground/70">
          [{annotation.start_offset}&ndash;{annotation.end_offset}]
        </span>
      </div>
    </div>
  )
}
