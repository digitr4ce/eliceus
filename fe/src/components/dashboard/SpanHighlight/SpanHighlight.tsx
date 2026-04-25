import { useEffect, memo, useMemo } from "react"

import type { Annotation, Entity, SidebarNavigationHandler } from "@/types"
import { resolveSegments } from "./utils"
import { EntityMark } from "./EntityMark"
import { EventMark } from "./EventMark"
import { OverlapMark } from "./OverlapMark"

type SpanHighlightProps = {
  text: string
  annotations: Annotation[]
  entityTypeColors: Record<string, string> | null
  entityBorderColor: string | null
  eventBorderColor: string | null
  entities: Entity[]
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
  entities,
  onAnnotationClick,
  highlightedSpanId,
  onShowInSidebar,
}: SpanHighlightProps) {
  const entitiesMap = useMemo(() => {
    const map = new Map<number, Entity>()
    for (const e of entities) map.set(e.id, e)
    return map
  }, [entities])

  const segments = useMemo(
    () => resolveSegments(text, annotations, entityTypeColors, entitiesMap),
    [text, annotations, entityTypeColors, entitiesMap],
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
        // TODO: Add an enum for segment types
        if (seg.type === "text") {
          return <span key={`t-${i}`}>{seg.content}</span>
        }
        if (seg.type === "entity") {
          return (
            <EntityMark
              key={`e-${seg.annotation.span_id}`}
              content={seg.content}
              annotation={seg.annotation}
              color={seg.color}
              borderColor={entityBorderColor}
              entities={entities}
              onClick={onAnnotationClick}
              onShowInSidebar={onShowInSidebar}
            />
          )
        }
        if (seg.type === "event") {
          return (
            <EventMark
              key={`ev-${seg.annotation.span_id}`}
              content={seg.content}
              annotation={seg.annotation}
              color={seg.color}
              borderColor={eventBorderColor}
              onClick={onAnnotationClick}
              onShowInSidebar={onShowInSidebar}
            />
          )
        }
        if (seg.type === "overlap") {
          return (
            <OverlapMark
              key={`o-${i}`}
              content={seg.content}
              annotations={seg.annotations}
              colors={seg.colors}
              entityBorderColor={entityBorderColor}
              eventBorderColor={eventBorderColor}
              entities={entities}
              onClick={onAnnotationClick}
              onShowInSidebar={onShowInSidebar}
            />
          )
        }
        return null
      })}
    </>
  )
})
