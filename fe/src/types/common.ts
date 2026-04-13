export type ISODateTime = string

export type Timestamped = {
  created_at: ISODateTime
}

export type FromSpanSelection = {
  document_part_id: number
  start_offset: number
  end_offset: number
  text: string
}

export type KnowledgeNodeAttributes = {
  label: string
  type: string | null
  properties: Record<string, unknown> | null
  embedding: number[] | null
}

export type OptionalKnowledgeNodeAttributes = {
  label?: string | null
  type?: string | null
  properties?: Record<string, unknown> | null
  embedding?: number[] | null
}

export type KnowledgeNode = {
  id: number
} & KnowledgeNodeAttributes &
  Timestamped

export type CreateKnowledgeNodeFromSpanPayload = FromSpanSelection &
  OptionalKnowledgeNodeAttributes
