import { API_URL, fetchJson } from "./client"
import type {
  Document,
  Entity,
  Event,
  LinkCreate,
  Span,
} from "@/types"

export async function createDocument(payload: {
  title?: string | null
  body: string
}): Promise<Document> {
  return fetchJson<Document>(`${API_URL}/documents`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export async function getDocument(id: number): Promise<Document> {
  return fetchJson<Document>(`${API_URL}/documents/${id}`)
}

export async function listDocuments(
  limit = 50,
  offset = 0,
): Promise<Document[]> {
  return fetchJson<Document[]>(
    `${API_URL}/documents?limit=${limit}&offset=${offset}`,
  )
}

export async function listDocumentSpans(
  documentId: number,
  limit = 200,
  offset = 0,
): Promise<Span[]> {
  return fetchJson<Span[]>(
    `${API_URL}/documents/${documentId}/spans?limit=${limit}&offset=${offset}`,
  )
}

export async function createSpan(payload: {
  document_id: number
  start_offset: number
  end_offset: number
  text: string
}): Promise<Span> {
  return fetchJson<Span>(`${API_URL}/spans`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export async function createEntityFromSpan(payload: {
  document_id: number
  start_offset: number
  end_offset: number
  text: string
  label?: string | null
  type?: string | null
  properties?: Record<string, unknown> | null
  embedding?: number[] | null
}): Promise<Entity> {
  return fetchJson<Entity>(`${API_URL}/entities`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export async function createEventFromSpan(payload: {
  document_id: number
  start_offset: number
  end_offset: number
  text: string
  label?: string | null
  type?: string | null
  properties?: Record<string, unknown> | null
  embedding?: number[] | null
}): Promise<Event> {
  return fetchJson<Event>(`${API_URL}/events`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export async function createLink(payload: LinkCreate): Promise<void> {
  return fetchJson<void>(`${API_URL}/links`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
}
