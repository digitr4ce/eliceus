export type AIProvider = "auto" | "openai_api" | "local"

export type AIConfigRead = {
  id: number
  document_id: number
  provider: AIProvider
  api_endpoint: string
  has_api_key: boolean
  model: string
  prompt_template: string
  entity_types: string[]
  event_types: string[]
  instructions: string
  created_at: string
  updated_at: string
}

export type AIConfigUpdate = {
  provider?: AIProvider
  api_endpoint?: string
  api_key?: string
  model?: string
  prompt_template?: string
  entity_types?: string[]
  event_types?: string[]
  instructions?: string
}

export type ModelRegistryEntry = {
  name: string
  model_path: string
  file_exists: boolean
  is_loaded: boolean
  file_size_mb: number
}

// TODO: Maybe make these enums? Look into that.
export type ExportFormat =
  | "json"
  | "csv"
  | "parquet"
  | "bio"
  | "jsonl"
  | "spacy"
  | "graphml"
  | "graphson"
  | "cypher"
  | "custom"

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
  warnings: string[]
}

export type PromptConfig = {
  entityTypes: string[]
  eventTypes: string[]
  instructions: string
}
