export type AnnotationNode = {
  id: number
  label: string
  type: string | null
  properties: Record<string, unknown> | null
  is_nickname: boolean
  main_entity_id: number | null
  involved_entity_ids: number[]
}

export type Annotation = {
  span_id: number
  document_part_id: number
  start_offset: number
  end_offset: number
  text: string
  entity: AnnotationNode | null
  event: AnnotationNode | null
  relation_info: Record<string, unknown> | null
}

export type AliasInfo = {
  main: AliasEntity | null
  nicknames: AliasEntity[]
}

export type AliasEntity = {
  id: number
  label: string
  type: string | null
  properties: Record<string, unknown> | null
}

export type VisibleTypes = ReadonlySet<"entity" | "event" | "relation">

export interface SpanLayer {
  annotation: Annotation
  color: string
}

export interface CombinedSegment {
  text: string
  entities: SpanLayer[]
  events: SpanLayer[]
  relations: SpanLayer[]
}