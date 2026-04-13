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
