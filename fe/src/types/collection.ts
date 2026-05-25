import type { Timestamped } from "./common"

export type AIProvider = "openai_compatible" | "openrouter" | "anthropic" | "google" | "local_llama"

export type Collection = {
  id: number
  title: string
  description: string | null
  metadata: Record<string, unknown> | null
  provider: AIProvider
  endpoint: string
  model: string
  entity_types: string[]
  event_types: string[]
  instructions: string
  prompt_template: string
  entity_type_colors: Record<string, string> | null
  entity_border_color: string | null
  event_border_color: string | null
  relation_type_colors: Record<string, string> | null
  relation_border_color: string | null
  api_key_masked: string
  embedding_provider: AIProvider
  embedding_endpoint: string
  embedding_model: string
  embedding_api_key_masked: string
} & Timestamped

export type CreateCollectionPayload = {
  title: string
  description?: string | null
  provider?: AIProvider
  api_key?: string
  endpoint?: string
  model?: string
  entity_types?: string[]
  event_types?: string[]
  instructions?: string
  prompt_template?: string
  entity_type_colors?: Record<string, string> | null
  entity_border_color?: string | null
  event_border_color?: string | null
  relation_type_colors?: Record<string, string> | null
  relation_border_color?: string | null
  embedding_provider?: AIProvider
  embedding_api_key?: string
  embedding_endpoint?: string
  embedding_model?: string
}

export type UpdateCollectionPayload = {
  title?: string | null
  description?: string | null
  provider?: AIProvider
  api_key?: string
  endpoint?: string
  model?: string
  entity_types?: string[]
  event_types?: string[]
  instructions?: string
  prompt_template?: string
  entity_type_colors?: Record<string, string> | null
  entity_border_color?: string | null
  event_border_color?: string | null
  relation_type_colors?: Record<string, string> | null
  relation_border_color?: string | null
  embedding_provider?: AIProvider
  embedding_api_key?: string
  embedding_endpoint?: string
  embedding_model?: string
}

export type SemanticSearchResult = {
  id: number
  document_id: number
  position: number
  body: string
  similarity: number
}

export type EmbeddingStatus = {
  total: number
  embedded: number
  errored: number
  remaining: number
}

export type DocumentEmbeddingStatus = {
  document_id: number
  document_title: string | null
  total_parts: number
  embedded_parts: number
}

export type PartEmbeddingStatus = {
  part_id: number
  position: number
  body_preview: string
  is_embedded: boolean
  embedding_error: string | null
}
