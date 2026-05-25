import type { Annotation, CombinedSegment, Entity, SpanLayer, VisibleTypes } from "@/types"
import { getEntityTypeColor, getEventTypeColor, getRelationTypeColor } from "@/lib/colors"

// TODO: Find a way to simplify this function
export function resolveSegments(
  text: string,
  annotations: Annotation[],
  entityTypeColors: Record<string, string> | null,
  entitiesMap: Map<number, Entity> = new Map(),
  relationTypeColors: Record<string, string> | null = null,
  visibleTypes: VisibleTypes | null = null,
): CombinedSegment[] {
  if (annotations.length === 0) {
    return [{ text, entities: [], events: [], relations: [] }]
  }

  // Clamp all annotations to valid offsets
  const clamped = annotations
    .map((a) => ({
      ...a,
      start_offset: Math.max(0, Math.min(a.start_offset, text.length)),
      end_offset: Math.max(0, Math.min(a.end_offset, text.length)),
    }))
    .filter((a) => a.start_offset < a.end_offset)

  if (clamped.length === 0) {
    return [{ text, entities: [], events: [], relations: [] }]
  }

  // Split into three independent groups
  const entityAnns = clamped.filter((a) => a.entity !== null && !a.relation_info)
  const eventAnns = clamped.filter((a) => a.event !== null && !a.relation_info)
  const relationAnns = clamped.filter((a) => a.relation_info !== null)

  // Collect ALL boundary points (start + end) from all three groups
  const boundaries = new Set<number>()
  boundaries.add(0)
  boundaries.add(text.length)
  for (const a of entityAnns) { boundaries.add(a.start_offset); boundaries.add(a.end_offset) }
  for (const a of eventAnns) { boundaries.add(a.start_offset); boundaries.add(a.end_offset) }
  for (const a of relationAnns) { boundaries.add(a.start_offset); boundaries.add(a.end_offset) }

  const sorted = [...boundaries].sort((a, b) => a - b)

  const showEntity = visibleTypes?.has("entity") !== false
  const showEvent = visibleTypes?.has("event") !== false
  const showRelation = visibleTypes?.has("relation") !== false

  const segments: CombinedSegment[] = []

  for (let i = 0; i < sorted.length - 1; i++) {
    const start = sorted[i]
    const end = sorted[i + 1]
    if (start >= end) continue
    const segText = text.slice(start, end)

    // Find covering annotations of each type
    const coveringEntities = showEntity
      ? entityAnns.filter((a) => a.start_offset <= start && a.end_offset >= end)
      : []
    const coveringEvents = showEvent
      ? eventAnns.filter((a) => a.start_offset <= start && a.end_offset >= end)
      : []
    const coveringRelations = showRelation
      ? relationAnns.filter((a) => a.start_offset <= start && a.end_offset >= end)
      : []

    const entityLayers: SpanLayer[] = coveringEntities.map((a) => ({
      annotation: a,
      color: entityColor(a, entityTypeColors, entitiesMap),
    }))
    const eventLayers: SpanLayer[] = coveringEvents.map((a) => ({
      annotation: a,
      color: eventColor(a, entityTypeColors),
    }))
    const relationLayers: SpanLayer[] = coveringRelations.map((a) => ({
      annotation: a,
      color: relationColor(a, relationTypeColors),
    }))

    segments.push({
      text: segText,
      entities: entityLayers,
      events: eventLayers,
      relations: relationLayers,
    })
  }

  return segments
}

function getNicknameColor(ann: Annotation, entitiesMap: Map<number, Entity>): string | null {
  if (!ann.entity?.is_nickname || !ann.entity.main_entity_id) return null
  const main = entitiesMap.get(ann.entity.main_entity_id)
  return main?.type ?? null
}

function entityColor(ann: Annotation, colors: Record<string, string> | null, entitiesMap: Map<number, Entity>): string {
  const type = getNicknameColor(ann, entitiesMap) ?? ann.entity?.type ?? null
  return getEntityTypeColor(type, colors)
}

function eventColor(ann: Annotation, colors: Record<string, string> | null): string {
  return getEventTypeColor(ann.event?.type ?? null, colors)
}

function relationColor(ann: Annotation, relationColors: Record<string, string> | null): string {
  const relation = ann.relation_info
    ? String((ann.relation_info as Record<string, unknown>).relation ?? "")
    : ""
  return getRelationTypeColor(relation || null, relationColors)
}
