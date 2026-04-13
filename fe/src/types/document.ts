import type { Timestamped } from "./common"
import type { DocumentPart } from "./document_part"

export type Document = {
  id: number
  title: string | null
  collection_id: number
  position: number
} & Timestamped

export type DocumentWithParts = Document & {
  parts: DocumentPart[]
}

export type CreateDocumentPayload = {
  title?: string | null
  collection_id: number
  body: string
}

export type UpdateDocumentPayload = {
  title?: string | null
}
