import { useState } from "react"

import { Layers } from "lucide-react"

import type { Annotation, Entity, Event, SidebarNavigationHandler } from "@/types"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Badge } from "@/components/ui/badge"
import { SectionHeader } from "@/components/ui/section-header"
import { EntityHoverPanel } from "./EntityHoverPanel"
import { EventHoverPanel } from "./EventHoverPanel"
import { RelationHoverPanel } from "./RelationHoverPanel"

type OverlapMarkProps = {
  content: string
  annotations: Annotation[]
  colors: string[]
  entityBorderColor: string | null
  eventBorderColor: string | null
  relationTypeColors: Record<string, string> | null
  entities: Entity[]
  events: Event[]
  onShowInSidebar: SidebarNavigationHandler
}

export function OverlapMark({
  content,
  annotations,
  colors,
  entityBorderColor,
  eventBorderColor,
  relationTypeColors,
  entities,
  events,
  onShowInSidebar,
}: OverlapMarkProps) {
  const [open, setOpen] = useState(false)
  const [activeIdx, setActiveIdx] = useState<number | null>(null)

  const active = activeIdx !== null ? annotations[activeIdx] : null
  const activeColor = activeIdx !== null ? colors[activeIdx] : colors[0]

  const hasEntity = annotations.some((a) => a.entity !== null)

  let borderStyle: string
  // TODO: This sitll seems rather complex for what it does. Simplify.
  if (active && (active.entity || active.relation_info)) {
    borderStyle = `2px solid ${entityBorderColor ?? activeColor}`
  } else if (active) {
    borderStyle = `2px dashed ${eventBorderColor ?? activeColor}`
  } else if (hasEntity) {
    borderStyle = `2px solid ${entityBorderColor ?? colors[0]}`
  } else {
    borderStyle = `2px dashed ${eventBorderColor ?? colors[0]}`
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <span
          data-span-id={annotations[0]?.span_id}
          className="rounded-sm px-0.5 cursor-pointer relative transition-colors hover:brightness-110"
          style={{
            background: `linear-gradient(135deg, ${colors.map((c, i) => `${c}${i === 0 ? "60" : "35"}`).join(", ")})`,
            border: borderStyle,
          }}
          onClick={(e) => {
            e.stopPropagation()
            setActiveIdx(null)
            setOpen(true)
          }}
        >
          {content}
          <span className="absolute -top-2 -right-1.5 inline-flex items-center justify-center h-4 w-4 rounded-full bg-foreground text-[9px] font-bold text-background shadow-md">
            <Layers className="h-2.5 w-2.5" />
          </span>
        </span>
      </PopoverTrigger>
      <PopoverContent className="w-72 p-3" align="start" sideOffset={6}>
        {active === null ? (
          <div className="space-y-2">
            <SectionHeader>Overlapping ({annotations.length})</SectionHeader>
            <div className="flex gap-1 flex-wrap">
              {annotations.map((ann, i) => {
                const c = colors[i]
                const label =
                  ann.entity?.label ??
                  ann.event?.label ??
                  (ann.relation_info
                    ? String((ann.relation_info as Record<string, unknown>).relation ?? "Relation")
                    : ann.text.slice(0, 30))
                const type = ann.entity?.type ?? ann.event?.type ?? ""
                return (
                  <Badge
                    key={i}
                    asChild
                    className="cursor-pointer text-[10px] hover:brightness-90"
                    style={{ backgroundColor: `${c}30`, color: c }}
                  >
                    <button onClick={() => setActiveIdx(i)}>
                      {label}{type ? ` (${type})` : ""}
                    </button>
                  </Badge>
                )
              })}
            </div>
          </div>
        ) : (
          <div>
            <button
              className="text-[10px] text-muted-foreground hover:text-foreground transition-colors mb-2"
              onClick={() => setActiveIdx(null)}
            >
              ← Back to all
            </button>
            {active?.entity ? (
              <EntityHoverPanel
                annotation={active}
                color={activeColor}
                entities={entities}
                onClose={() => setOpen(false)}
                onShowInSidebar={onShowInSidebar}
              />
            ) : active?.event ? (
              <EventHoverPanel
                annotation={active}
                color={activeColor}
                entities={entities}
                onClose={() => setOpen(false)}
                onShowInSidebar={onShowInSidebar}
              />
            ) : active?.relation_info ? (
              <RelationHoverPanel
                annotation={active}
                color={activeColor}
                entities={entities}
                events={events}
                relationTypeColors={relationTypeColors}
                onClose={() => setOpen(false)}
                onShowInSidebar={onShowInSidebar}
              />
            ) : null}
          </div>
        )}
      </PopoverContent>
    </Popover>
  )
}
