export type AIConfig = {
  endpoint: string
  apiKey: string
  model: string
}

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

export type PromptConfig = {
  entityTypes: string[]
  eventTypes: string[]
  instructions: string
}
