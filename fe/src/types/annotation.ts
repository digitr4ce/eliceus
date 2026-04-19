export type AnnotationNode = {
  id: number
  label: string
  type: string | null
  properties: Record<string, unknown> | null
  is_nickname: boolean
  main_entity_id: number | null
}

export type Annotation = {
  span_id: number
  document_part_id: number
  start_offset: number
  end_offset: number
  text: string
  entity: AnnotationNode | null
  event: AnnotationNode | null
}

export type ResolvedSegment = {
  type: "text"
  content: string
} | {
  type: "entity"
  content: string
  annotation: Annotation
  color: string
} | {
  type: "event"
  content: string
  annotation: Annotation
  color: string
} | {
  type: "overlap"
  content: string
  annotations: Annotation[]
  colors: string[]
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