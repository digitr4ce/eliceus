import type { Annotation, Entity, Event, SidebarNavigationHandler } from "@/types"

import { useState } from "react"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Layers } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { SectionHeader } from "@/components/ui/section-header"
import { EntityHoverPanel } from "./EntityHoverPanel"
import { EventHoverPanel } from "./EventHoverPanel"
import { RelationHoverPanel } from "./RelationHoverPanel"
import type { CombinedSegment } from "@/types"

type AnnotatedSpanProps = {
  segment: CombinedSegment
  entityBorderColor: string | null
  eventBorderColor: string | null
  relationBorderColor: string | null
  relationTypeColors: Record<string, string> | null
  entities: Entity[]
  events: Event[]
  onShowInSidebar: SidebarNavigationHandler
  highlightedSpanId?: number | null
}

// TODO: Extract the Highlighted logic in a separate component, it should be the same for all types of spans.

const OPACITY = 0.2

function hexWithOpacity(hex: string, opacity: number): string {
  return `${hex}${Math.round(opacity * 255).toString(16).padStart(2, "0")}`
}

export function AnnotatedSpan({
  segment,
  entityBorderColor,
  eventBorderColor,
  relationBorderColor,
  relationTypeColors,
  entities,
  events,
  onShowInSidebar,
  highlightedSpanId,
}: AnnotatedSpanProps) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState<Annotation | null>(null)
  const [activeColor, setActiveColor] = useState("")

  const allAnns = [
    ...segment.entities.map((e) => ({ ...e, type: "entity" as const })),
    ...segment.events.map((e) => ({ ...e, type: "event" as const })),
    ...segment.relations.map((e) => ({ ...e, type: "relation" as const })),
  ]

  const totalLayers = allAnns.length
  const isOverlap = totalLayers > 1
  const highlighted = highlightedSpanId != null && allAnns.some((a) => a.annotation.span_id === highlightedSpanId)

  const openPopover = (ann: Annotation, color: string) => {
    setActive(ann)
    setActiveColor(color)
    setOpen(true)
  }

  if (!isOverlap) {
    if (segment.entities.length === 1) {
      const { annotation, color } = segment.entities[0]
      const border = entityBorderColor ?? color
      return (
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <span
              data-span-id={annotation.span_id}
              data-highlighted={highlighted ? "true" : undefined}
              className="rounded-sm px-0.5 cursor-pointer transition-colors hover:brightness-110"
              style={{
                backgroundColor: hexWithOpacity(color, OPACITY),
                border: `2px solid ${border}`,
                position: highlighted ? ("relative" as const) : undefined,
              }}
              onClick={(e) => { e.stopPropagation(); openPopover(annotation, color) }}
            >
              {highlighted && (
                <span className="absolute inset-0 -inset-y-0.5 rounded-sm bg-amber-300/50 animate-pulse pointer-events-none" style={{ boxShadow: "0 0 0 2px rgba(251, 191, 36, 0.6)" }} />
              )}
              <span className={highlighted ? "relative" : undefined}>{segment.text}</span>
            </span>
          </PopoverTrigger>
          <PopoverContent className="w-72 p-3" align="start" sideOffset={6}>
            <EntityHoverPanel
              annotation={annotation}
              color={color}
              entities={entities}
              onClose={() => setOpen(false)}
              onShowInSidebar={onShowInSidebar}
            />
          </PopoverContent>
        </Popover>
      )
    }
    if (segment.events.length === 1) {
      const { annotation, color } = segment.events[0]
      const border = eventBorderColor ?? color
      return (
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <span
              data-span-id={annotation.span_id}
              data-highlighted={highlighted ? "true" : undefined}
              className="rounded-sm px-0.5 cursor-pointer transition-colors hover:brightness-110"
              style={{
                backgroundColor: hexWithOpacity(color, OPACITY),
                border: `2px dashed ${border}`,
                position: highlighted ? ("relative" as const) : undefined,
              }}
              onClick={(e) => { e.stopPropagation(); openPopover(annotation, color) }}
            >
              {highlighted && (
                <span className="absolute inset-0 -inset-y-0.5 rounded-sm bg-amber-300/50 animate-pulse pointer-events-none" style={{ boxShadow: "0 0 0 2px rgba(251, 191, 36, 0.6)" }} />
              )}
              <span className={highlighted ? "relative" : undefined}>{segment.text}</span>
            </span>
          </PopoverTrigger>
          <PopoverContent className="w-72 p-3" align="start" sideOffset={6}>
            <EventHoverPanel
              annotation={annotation}
              color={color}
              entities={entities}
              onClose={() => setOpen(false)}
              onShowInSidebar={onShowInSidebar}
            />
          </PopoverContent>
        </Popover>
      )
    }
    if (segment.relations.length === 1) {
      const { annotation, color } = segment.relations[0]
      return (
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <span
              data-span-id={annotation.span_id}
              data-highlighted={highlighted ? "true" : undefined}
              className="rounded-sm px-0.5 cursor-pointer transition-colors hover:brightness-110"
              style={{
                backgroundColor: hexWithOpacity(color, OPACITY * 0.5),
                borderBottom: `3px solid ${relationBorderColor ?? color}`,
                position: highlighted ? ("relative" as const) : undefined,
              }}
              onClick={(e) => { e.stopPropagation(); openPopover(annotation, color) }}
            >
              {highlighted && (
                <span className="absolute inset-0 -inset-y-0.5 rounded-sm bg-amber-300/50 animate-pulse pointer-events-none" style={{ boxShadow: "0 0 0 2px rgba(251, 191, 36, 0.6)" }} />
              )}
              <span className={highlighted ? "relative" : undefined}>{segment.text}</span>
            </span>
          </PopoverTrigger>
          <PopoverContent className="w-72 p-3" align="start" sideOffset={6}>
            <RelationHoverPanel
              annotation={annotation}
              color={color}
              entities={entities}
              events={events}
              relationTypeColors={relationTypeColors}
              onClose={() => setOpen(false)}
              onShowInSidebar={onShowInSidebar}
            />
          </PopoverContent>
        </Popover>
      )
    }
    return <span>{segment.text}</span>
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <span
          data-highlighted={highlighted ? "true" : undefined}
          className="inline-grid align-top rounded-sm cursor-pointer relative hover:brightness-105"
          onClick={(e) => {
            e.stopPropagation()
            setActive(null)
            setOpen(true)
          }}
        >
          {highlighted && (
            <span className="absolute inset-0 -inset-y-0.5 rounded-sm bg-amber-300/50 animate-pulse pointer-events-none z-20" style={{ boxShadow: "0 0 0 2px rgba(251, 191, 36, 0.6)" }} />
          )}
          {allAnns.map(({ annotation, color, type }) => {
            if (type === "entity") {
              const border = entityBorderColor ?? color
              return (
                <span
                  key={`e-${annotation.span_id}`}
                  className="px-0.5"
                  style={{
                    gridArea: "1/1",
                    backgroundColor: hexWithOpacity(color, OPACITY),
                    borderLeft: `2px solid ${border}`,
                    borderRight: `2px solid ${border}`,
                  }}
                />
              )
            }
            if (type === "event") {
              const border = eventBorderColor ?? color
              return (
                <span
                  key={`ev-${annotation.span_id}`}
                  className="px-0.5"
                  style={{
                    gridArea: "1/1",
                    backgroundColor: hexWithOpacity(color, OPACITY),
                    borderLeft: `2px dashed ${border}`,
                    borderRight: `2px dashed ${border}`,
                  }}
                />
              )
            }
            const border = relationBorderColor ?? color
            return (
              <span
                key={`r-${annotation.span_id}`}
                className="px-0.5"
                style={{
                  gridArea: "1/1",
                  backgroundColor: hexWithOpacity(color, OPACITY * 0.5),
                  borderBottom: `3px solid ${border}`,
                }}
              />
            )
          })}
          <span className="px-0.5 relative z-10" style={{ gridArea: "1/1" }}>
            {segment.text}
          </span>
          <span className="absolute -top-2 -right-1.5 inline-flex items-center justify-center h-4 w-4 rounded-full bg-foreground text-[9px] font-bold text-background shadow-md z-10">
            <Layers className="h-2.5 w-2.5" />
          </span>
        </span>
      </PopoverTrigger>
      <PopoverContent className="w-72 p-3" align="start" sideOffset={6}>
        {!active ? (
          <div className="space-y-2">
            <SectionHeader>Overlapping ({totalLayers})</SectionHeader>
            <div className="flex gap-1 flex-wrap">
              {allAnns.map(({ annotation, color }, i) => {
                const label =
                  annotation.entity?.label ??
                  annotation.event?.label ??
                  (annotation.relation_info
                    ? String((annotation.relation_info as Record<string, unknown>).relation ?? "Relation")
                    : annotation.text.slice(0, 30))
                const typeTag =
                  annotation.entity?.type ??
                  annotation.event?.type ??
                  ""
                return (
                  <Badge key={i} asChild className="cursor-pointer text-[10px] hover:brightness-90" style={{ backgroundColor: `${color}30`, color }}>
                    <button onClick={() => { setActive(annotation); setActiveColor(color) }}>
                      {label}{typeTag ? ` (${typeTag})` : ""}
                    </button>
                  </Badge>
                )
              })}
            </div>
          </div>
        ) : (
          <div>
            <button className="text-[10px] text-muted-foreground hover:text-foreground transition-colors mb-2" onClick={() => setActive(null)}>
              ← Back to all
            </button>
            {active.entity ? (
              <EntityHoverPanel annotation={active} color={activeColor} entities={entities} onClose={() => setOpen(false)} onShowInSidebar={onShowInSidebar} />
            ) : active.event ? (
              <EventHoverPanel annotation={active} color={activeColor} entities={entities} onClose={() => setOpen(false)} onShowInSidebar={onShowInSidebar} />
            ) : active.relation_info ? (
              <RelationHoverPanel annotation={active} color={activeColor} entities={entities} events={events} relationTypeColors={relationTypeColors} onClose={() => setOpen(false)} onShowInSidebar={onShowInSidebar} />
            ) : null}
          </div>
        )}
      </PopoverContent>
    </Popover>
  )
}
