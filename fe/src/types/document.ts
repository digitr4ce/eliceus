import type { Timestamped } from "./common"

export type Document = {
  id: number
  title: string | null
  body: string
} & Timestamped

export type CreateDocumentPayload = {
  title?: string | null
  body: string
}

export type UpdateDocumentPayload = {
  title?: string | null
  body: string
}
