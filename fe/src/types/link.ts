export type LinkCreate = {
  from_type: string
  from_id: number
  to_type: string
  to_id: number
  relation: string
}

export type Link = {
  from_type: string
  from_id: number
  from_label: string
  to_type: string
  to_id: number
  to_label: string
  relation: string
}
