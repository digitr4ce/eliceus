import { X, ArrowLeft } from "lucide-react"
import { toast } from "sonner"

import type { Annotation, Entity, SidebarNavigationHandler } from "@/types"
import {
  useCreateEntityAliasMutation,
  useDeleteEntityAliasMutation,
} from "@/api/knowledge"
import { Badge } from "@/components/ui/badge"
import { AliasSection } from "./EntityPanelSections/AliasSection"
import { EntityEventsSection } from "./EntityPanelSections/EntityEventsSection"
import { EditEntitySection } from "./EntityPanelSections/EditEntitySection"

type EntityHoverPanelProps = {
  annotation: Annotation
  color: string
  entities: Entity[]
  onClose: () => void
  onShowInSidebar: SidebarNavigationHandler
}

export function EntityHoverPanel({ annotation, color, entities, onClose, onShowInSidebar }: EntityHoverPanelProps) {
  const node = annotation.entity ?? annotation.event
  const createAliasMutation = useCreateEntityAliasMutation()
  const deleteAliasMutation = useDeleteEntityAliasMutation()

  if (!node) return null

  const isEntity = !!annotation.entity
  const entityId = node.id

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

      {isEntity && <AliasSection
        entityId={entityId}
        entities={entities}
        onCreateAlias={(mainEntityId) => createAliasMutation.mutate({ entityId, mainEntityId }, {
          onSuccess: () => toast.success("Alias created"),
          onError: (err) => toast.error(`Failed to create alias: ${err instanceof Error ? err.message : String(err)}`),
        })}
        onDeleteAlias={() => deleteAliasMutation.mutate(entityId, {
          onSuccess: () => toast.success("Alias removed"),
          onError: (err) => toast.error(`Failed to remove alias: ${err instanceof Error ? err.message : String(err)}`),
        })}
      />}

      {isEntity && <EntityEventsSection entityId={entityId} />}

      {isEntity && <EditEntitySection
        entity={node}
        span={annotation}
      />}

      {annotation.event && (
        <div className="text-[10px] text-muted-foreground pt-1 border-t">
          Event: {annotation.event.label}
          {annotation.event.type && ` (${annotation.event.type})`}
        </div>
      )}

      <div className="flex gap-1 pt-1 border-t">
        <button
          className="flex items-center gap-1 text-[10px] text-muted-foreground hover:text-foreground transition-colors"
          onClick={() => onShowInSidebar("span", annotation.span_id)}
        >
          <ArrowLeft className="h-2.5 w-2.5" />
          show in spans
        </button>
        {isEntity && (
          <button
            className="flex items-center gap-1 text-[10px] text-muted-foreground hover:text-foreground transition-colors"
            onClick={() => onShowInSidebar("entity", entityId)}
          >
            <ArrowLeft className="h-2.5 w-2.5" />
            show in entities
          </button>
        )}
      </div>
    </div>
  )
}
