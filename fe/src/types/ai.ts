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
  events_skipped: string[]
  relations_created: number
}
