import type { Timestamped } from "./common"

export type DocumentPart = {
  id: number
  document_id: number
  position: number
  body: string
} & Timestamped

export type CreateDocumentPartPayload = {
  body: string
  position?: number
}

export type UpdateDocumentPartPayload = {
  body?: string
  position?: number
}
