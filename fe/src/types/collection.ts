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
  api_key_masked: string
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
}
