export type Document = {
  id: number
  title: string | null
  body: string
  created_at: string
}

export type Span = {
  id: number
  document_id: number
  start_offset: number
  end_offset: number
  text: string
  created_at: string
}

export type Entity = {
  id: number
  label: string
  type: string | null
  properties: Record<string, unknown> | null
  embedding: number[] | null
  created_at: string
}

export type Event = {
  id: number
  label: string
  type: string | null
  properties: Record<string, unknown> | null
  embedding: number[] | null
  created_at: string
}

export type LinkCreate = {
  from_type: string
  from_id: number
  to_type: string
  to_id: number
  relation: string
}
