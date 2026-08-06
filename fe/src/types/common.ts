export const SIDEBAR_ITEM_TYPES = ["span", "entity", "event"] as const
export type SidebarItemType = (typeof SIDEBAR_ITEM_TYPES)[number]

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

export type CreateEventFromSpanPayload = CreateKnowledgeNodeFromSpanPayload & {
  from_entity_id?: number
  to_entity_id?: number
  involved_entity_ids?: number[]
}

export type SidebarNavigationHandler = (itemType: SidebarItemType, itemId: number) => void
