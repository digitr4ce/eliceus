import type { Annotation, Entity, Event, SidebarNavigationHandler } from "@/types"
import { Badge } from "@/components/ui/badge"
import { X, ArrowLeft } from "lucide-react"
import { getRelationTypeColor } from "@/lib/colors"

type RelationHoverPanelProps = {
  annotation: Annotation
  color: string
  entities: Entity[]
  events: Event[]
  relationTypeColors: Record<string, string> | null
  onClose: () => void
  onShowInSidebar: SidebarNavigationHandler
}

export function RelationHoverPanel({
  annotation,
  color,
  entities,
  events,
  relationTypeColors,
  onClose,
  onShowInSidebar,
}: RelationHoverPanelProps) {
  const info = annotation.relation_info as Record<string, unknown> | null
  if (!info) return null

  const relation = String(info.relation ?? "")
  const fromType = String(info.from_type ?? "")
  const fromId = Number(info.from_id)
  const toType = String(info.to_type ?? "")
  const toId = Number(info.to_id)

  const fromLabel =
    fromType === "entity"
      ? entities.find((e) => e.id === fromId)?.label ?? `#${fromId}`
      : events.find((e) => e.id === fromId)?.label ?? `#${fromId}`
  const toLabel =
    toType === "entity"
      ? entities.find((e) => e.id === toId)?.label ?? `#${toId}`
      : events.find((e) => e.id === toId)?.label ?? `#${toId}`

  return (
    <div className="space-y-2.5">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className="inline-block h-2.5 w-2.5 rounded-full shrink-0"
            style={{ backgroundColor: color }}
          />
          <span className="font-medium text-sm">Relation</span>
        </div>
        <button
          className="text-muted-foreground hover:text-foreground transition-colors shrink-0"
          title="Close"
          onClick={onClose}
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      <Badge
        className="text-[10px]"
        style={{
          backgroundColor: `${getRelationTypeColor(relation, relationTypeColors)}30`,
          color: getRelationTypeColor(relation, relationTypeColors),
        }}
      >
        {relation}
      </Badge>
      <div className="text-xs">
        <span className="font-medium">{fromLabel}</span>
        <span className="text-muted-foreground/70"> → </span>
        <span className="font-medium">{toLabel}</span>
      </div>
      <div className="text-xs text-muted-foreground">
        &ldquo;{annotation.text}&rdquo;{" "}
        <span className="text-muted-foreground/70">
          [{annotation.start_offset}&ndash;{annotation.end_offset}]
        </span>
      </div>
      <div className="flex gap-1 pt-1 border-t">
        <button
          className="flex items-center gap-1 text-[10px] text-muted-foreground hover:text-foreground transition-colors"
          onClick={() => onShowInSidebar("span", annotation.span_id)}
        >
          <ArrowLeft className="h-2.5 w-2.5" />
          show in spans
        </button>
      </div>
    </div>
  )
}
