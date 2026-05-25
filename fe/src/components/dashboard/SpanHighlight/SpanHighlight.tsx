import { useEffect, memo, useMemo } from "react"

import type { Annotation, Entity, Event, SidebarNavigationHandler, VisibleTypes } from "@/types"
import { resolveSegments } from "./utils"
import { EntityMark } from "./EntityMark"
import { EventMark } from "./EventMark"
import { RelationMark } from "./RelationMark"
import { AnnotatedSpan } from "./AnnotatedSpan"

type SpanHighlightProps = {
  text: string
  annotations: Annotation[]
  entityTypeColors: Record<string, string> | null
  entityBorderColor: string | null
  eventBorderColor: string | null
  relationTypeColors: Record<string, string> | null
  relationBorderColor: string | null
  entities: Entity[]
  events: Event[]
  visibleTypes?: VisibleTypes | null
  onAnnotationClick?: (annotation: Annotation) => void
  highlightedSpanId: number | null
  onShowInSidebar: SidebarNavigationHandler
}

export const SpanHighlight = memo(function SpanHighlight({
  text,
  annotations,
  entityTypeColors,
  entityBorderColor,
  eventBorderColor,
  relationTypeColors,
  relationBorderColor,
  entities,
  events,
  visibleTypes,
  highlightedSpanId,
  onShowInSidebar,
}: SpanHighlightProps) {
  const entitiesMap = useMemo(() => {
    const map = new Map<number, Entity>()
    for (const e of entities) map.set(e.id, e)
    return map
  }, [entities])

  const segments = useMemo(
    () => resolveSegments(text, annotations, entityTypeColors, entitiesMap, relationTypeColors, visibleTypes ?? null),
    [text, annotations, entityTypeColors, entitiesMap, relationTypeColors, visibleTypes],
  )

  useEffect(() => {
    if (highlightedSpanId == null) return
    const el = document.querySelector(`[data-span-id="${highlightedSpanId}"]`)
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" })
      el.classList.add("animate-pulse", "ring-2", "ring-amber-400", "ring-offset-1")
      const timer = setTimeout(() => {
        el.classList.remove("animate-pulse", "ring-2", "ring-amber-400", "ring-offset-1")
      }, 2000)
      return () => clearTimeout(timer)
    }
  }, [highlightedSpanId])

  return (
    <>
      {segments.map((seg, i) => {
        const totalLayers = seg.entities.length + seg.events.length + seg.relations.length
        if (totalLayers === 0) return <span key={`t-${i}`}>{seg.text}</span>
        if (totalLayers > 1) {
          return (
            <AnnotatedSpan
              key={`o-${i}`}
              segment={seg}
              entityBorderColor={entityBorderColor}
              eventBorderColor={eventBorderColor}
              relationBorderColor={relationBorderColor}
              relationTypeColors={relationTypeColors}
              entities={entities}
              events={events}
              onShowInSidebar={onShowInSidebar}
            />
          )
        }
        if (seg.entities.length === 1) {
          return (
            <EntityMark
              key={`e-${seg.entities[0].annotation.span_id}`}
              content={seg.text}
              annotation={seg.entities[0].annotation}
              color={seg.entities[0].color}
              borderColor={entityBorderColor}
              entities={entities}
              onShowInSidebar={onShowInSidebar}
            />
          )
        }
        if (seg.events.length === 1) {
          return (
            <EventMark
              key={`ev-${seg.events[0].annotation.span_id}`}
              content={seg.text}
              annotation={seg.events[0].annotation}
              color={seg.events[0].color}
              borderColor={eventBorderColor}
              onShowInSidebar={onShowInSidebar}
            />
          )
        }
        if (seg.relations.length === 1) {
          return (
            <RelationMark
              key={`r-${seg.relations[0].annotation.span_id}`}
              content={seg.text}
              annotation={seg.relations[0].annotation}
              color={seg.relations[0].color}
              borderColor={relationBorderColor}
              entities={entities}
              events={events}
              relationTypeColors={relationTypeColors}
              onShowInSidebar={onShowInSidebar}
            />
          )
        }
        return <span key={`t-${i}`}>{seg.text}</span>
      })}
    </>
  )
})
