import type { Annotation, Entity } from "@/types"
import { getEntityTypeColor, getEventTypeColor } from "@/lib/colors"
import type { ResolvedSegment } from "@/types/annotation"

// TODO: Try simplifying this function
export function resolveSegments(
  text: string,
  annotations: Annotation[],
  entityTypeColors: Record<string, string> | null,
  entitiesMap: Map<number, Entity> = new Map(),
): ResolvedSegment[] {
  if (annotations.length === 0) {
    return [{ type: "text", content: text }]
  }

  const clamped = annotations
    .map((a) => ({
      ...a,
      start_offset: Math.max(0, Math.min(a.start_offset, text.length)),
      end_offset: Math.max(0, Math.min(a.end_offset, text.length)),
    }))
    .filter((a) => a.start_offset < a.end_offset)

  if (clamped.length === 0) {
    return [{ type: "text", content: text }]
  }

  const segments: ResolvedSegment[] = []
  let cursor = 0

  while (cursor < text.length) {
    const covering = clamped.filter((a) => a.start_offset <= cursor && a.end_offset > cursor)

    if (covering.length === 0) {
      const nextStart = clamped.find((a) => a.start_offset > cursor)?.start_offset ?? text.length
      if (nextStart > cursor) {
        segments.push({ type: "text", content: text.slice(cursor, nextStart) })
      }
      cursor = nextStart
      continue
    }

    const end = Math.min(...covering.map((a) => a.end_offset))
    const content = text.slice(cursor, end)

    const entityAnns = covering.filter((a) => a.entity !== null)
    const eventAnns = covering.filter((a) => a.event !== null)

    if (entityAnns.length > 0 && eventAnns.length > 0) {
      const colors = [
        ...entityAnns.map((a) => resolveColor(a, entityTypeColors, entitiesMap)),
        ...eventAnns.map((a) => resolveEventColor(a, entityTypeColors)),
      ]
      segments.push({ type: "overlap", content, annotations: covering, colors })
    } else if (entityAnns.length > 0) {
      const primary = entityAnns[0]
      segments.push({
        type: "entity",
        content,
        annotation: primary,
        color: resolveColor(primary, entityTypeColors, entitiesMap),
      })
    } else if (eventAnns.length > 0) {
      const primary = eventAnns[0]
      segments.push({
        type: "event",
        content,
        annotation: primary,
        color: resolveEventColor(primary, entityTypeColors),
      })
    }

    cursor = end
  }

  return segments
}

function getNicknameColor(
  ann: Annotation,
  entitiesMap: Map<number, Entity>,
): string | null {
  if (!ann.entity?.is_nickname || !ann.entity.main_entity_id) return null
  const mainEntity = entitiesMap.get(ann.entity.main_entity_id)
  if (!mainEntity) return null
  return mainEntity.type ?? null
}

function resolveColor(
  ann: Annotation,
  colors: Record<string, string> | null,
  entitiesMap: Map<number, Entity> = new Map(),
): string {
  const nicknameType = getNicknameColor(ann, entitiesMap)
  const type = nicknameType ?? ann.entity?.type ?? null
  return getEntityTypeColor(type, colors)
}

function resolveEventColor(
  ann: Annotation,
  colors: Record<string, string> | null,
): string {
  const type = ann.event?.type ?? null
  return getEventTypeColor(type, colors)
}
