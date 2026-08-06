export type ExtractionResult = {
  entities: Array<{
    label: string
    type: string
    start_offset: number
    end_offset: number
  }>
  events: Array<{
    label: string
    type: string
    start_offset: number
    end_offset: number
  }>
  relations: Array<{
    source: string
    target: string
    relation: string
  }>
}

export type ExtractionSaveSummary = {
  entities_created: number
  events_created: number
  events_skipped: Array<{ label: string; event_id: number }>
  relations_created: number
  relations_skipped: string[]
}

export interface ChatMessage {
  role: "user" | "assistant" | "system"
  content: string
}

export interface UseChatOptions {
  collectionId: number | null
  documentPartId?: number | null
}

export type EntityFollowUpItem = {
  label: string
  type: string
  role?: string
  start_offset?: number | null
  end_offset?: number | null
  is_new?: boolean
}

export type SingleEventFollowUpResult = {
  event_id: number
  event_label: string
  entities_found: number
  entities: EntityFollowUpItem[]
  error?: string | null
}

export type EntityFollowUpBatchResponse = {
  total_entities_found: number
  results: SingleEventFollowUpResult[]
}
