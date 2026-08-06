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
    const el = document.querySelector('[data-highlighted="true"]')
    el?.scrollIntoView({ behavior: "smooth", block: "center" })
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
              highlightedSpanId={highlightedSpanId}
            />
          )
        }
        // TODO: Is this the best way to do this?
        if (seg.entities.length === 1) {
          const { annotation, color } = seg.entities[0]
          return (
            <EntityMark
              key={`e-${annotation.span_id}`}
              content={seg.text}
              annotation={annotation}
              color={color}
              borderColor={entityBorderColor}
              entities={entities}
              onShowInSidebar={onShowInSidebar}
              highlighted={highlightedSpanId === annotation.span_id}
            />
          )
        }
        if (seg.events.length === 1) {
          const { annotation, color } = seg.events[0]
          return (
            <EventMark
              key={`ev-${annotation.span_id}`}
              content={seg.text}
              annotation={annotation}
              color={color}
              borderColor={eventBorderColor}
              entities={entities}
              onShowInSidebar={onShowInSidebar}
              highlighted={highlightedSpanId === annotation.span_id}
            />
          )
        }
        if (seg.relations.length === 1) {
          const { annotation, color } = seg.relations[0]
          return (
            <RelationMark
              key={`r-${annotation.span_id}`}
              content={seg.text}
              annotation={annotation}
              color={color}
              borderColor={relationBorderColor}
              entities={entities}
              events={events}
              relationTypeColors={relationTypeColors}
              onShowInSidebar={onShowInSidebar}
              highlighted={highlightedSpanId === annotation.span_id}
            />
          )
        }
        return <span key={`t-${i}`}>{seg.text}</span>
      })}
    </>
  )
})
