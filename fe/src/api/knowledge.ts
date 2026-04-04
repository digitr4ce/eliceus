import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { API_URL } from "./config"
import { fetchJson } from "./client"
import { AppError } from "./errors"
import type {
  CreateDocumentPayload,
  CreateEntityFromSpanPayload,
  CreateEventFromSpanPayload,
  CreateSpanPayload,
  Document,
  Entity,
  Event,
  GraphExport,
  LinkCreate,
  Span,
} from "@/types"

const MAX_QUERY_RETRIES = 2
const MAX_MUTATION_RETRIES = 1

function toAppError(error: unknown): AppError {
  return AppError.fromUnknown(error)
}

function shouldRetry(error: unknown, failureCount: number, max: number): boolean {
  if (failureCount >= max) {
    return false
  }
  const appError = toAppError(error)
  if (appError.kind === "api" && appError.status !== undefined && appError.status < 500) {
    return false
  }
  return true
}

function queryRetry(failureCount: number, error: unknown): boolean {
  return shouldRetry(error, failureCount, MAX_QUERY_RETRIES)
}

function mutationRetry(failureCount: number, error: unknown): boolean {
  return shouldRetry(error, failureCount, MAX_MUTATION_RETRIES)
}

export const knowledgeQueryKeys = {
  allDocuments: ["documents"] as const,
  graph: ["graph"] as const,
  documentSpansPrefix: (documentId: number) =>
    ["documents", documentId, "spans"] as const,
  documentSpans: (documentId: number, limit: number, offset: number) =>
    ["documents", documentId, "spans", limit, offset] as const,
}

export async function createDocument(
  payload: CreateDocumentPayload,
): Promise<Document> {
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

export async function createSpan(
  payload: CreateSpanPayload,
): Promise<Span> {
  return fetchJson<Span>(`${API_URL}/spans`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export async function createEntityFromSpan(
  payload: CreateEntityFromSpanPayload,
): Promise<Entity> {
  return fetchJson<Entity>(`${API_URL}/entities`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export async function createEventFromSpan(
  payload: CreateEventFromSpanPayload,
): Promise<Event> {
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

export async function getGraph(): Promise<GraphExport> {
  return fetchJson<GraphExport>(`${API_URL}/graph`)
}

export async function listEntities(
  limit = 500,
  offset = 0,
): Promise<Entity[]> {
  return fetchJson<Entity[]>(
    `${API_URL}/entities?limit=${limit}&offset=${offset}`,
  )
}

export async function listEvents(
  limit = 500,
  offset = 0,
): Promise<Event[]> {
  return fetchJson<Event[]>(
    `${API_URL}/events?limit=${limit}&offset=${offset}`,
  )
}

export function useGraphQuery() {
  return useQuery({
    queryKey: knowledgeQueryKeys.graph,
    queryFn: async () => {
      try {
        return await getGraph()
      } catch (error: unknown) {
        throw toAppError(error)
      }
    },
    retry: queryRetry,
  })
}

export function useDocumentsQuery() {
  return useQuery({
    queryKey: knowledgeQueryKeys.allDocuments,
    queryFn: async () => {
      try {
        return await listDocuments(500, 0)
      } catch (error: unknown) {
        throw toAppError(error)
      }
    },
    retry: queryRetry,
  })
}

export function useDocumentEntitiesQuery(
  documentId: number | null,
  limit = 500,
  offset = 0,
) {
  return useQuery({
    queryKey:
      documentId === null
        ? ["documents", "none", "entities", limit, offset]
        : ["documents", documentId, "entities", limit, offset],
    queryFn: () => {
      if (documentId === null) {
        return Promise.resolve([] as Entity[])
      }
      return fetchJson<Entity[]>(
        `${API_URL}/documents/${documentId}/entities?limit=${limit}&offset=${offset}`,
      )
    },
    enabled: documentId !== null,
    retry: queryRetry,
  })
}

export function useDocumentEventsQuery(
  documentId: number | null,
  limit = 500,
  offset = 0,
) {
  return useQuery({
    queryKey:
      documentId === null
        ? ["documents", "none", "events", limit, offset]
        : ["documents", documentId, "events", limit, offset],
    queryFn: () => {
      if (documentId === null) {
        return Promise.resolve([] as Event[])
      }
      return fetchJson<Event[]>(
        `${API_URL}/documents/${documentId}/events?limit=${limit}&offset=${offset}`,
      )
    },
    enabled: documentId !== null,
    retry: queryRetry,
  })
}

export function useDocumentSpansQuery(
  documentId: number | null,
  limit = 200,
  offset = 0,
) {
  return useQuery({
    queryKey:
      documentId === null
        ? ["documents", "none", "spans", limit, offset]
        : knowledgeQueryKeys.documentSpans(documentId, limit, offset),
    queryFn: () => {
      if (documentId === null) {
        return Promise.resolve([] as Span[])
      }
      return listDocumentSpans(documentId, limit, offset)
    },
    enabled: documentId !== null,
    retry: queryRetry,
  })
}

export function useCreateDocumentMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (payload: CreateDocumentPayload) => {
      try {
        return await createDocument(payload)
      } catch (error: unknown) {
        throw toAppError(error)
      }
    },
    retry: mutationRetry,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: knowledgeQueryKeys.allDocuments })
      await queryClient.invalidateQueries({ queryKey: knowledgeQueryKeys.graph })
    },
  })
}

export function useGetDocumentMutation() {
  return useMutation({
    mutationFn: async (id: number) => {
      try {
        return await getDocument(id)
      } catch (error: unknown) {
        throw toAppError(error)
      }
    },
    retry: mutationRetry,
  })
}

export function useCreateEntityFromSpanMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (payload: CreateEntityFromSpanPayload) => {
      try {
        return await createEntityFromSpan(payload)
      } catch (error: unknown) {
        throw toAppError(error)
      }
    },
    retry: mutationRetry,
    onMutate: async (payload: CreateEntityFromSpanPayload) => {
      const spansPrefix = knowledgeQueryKeys.documentSpansPrefix(payload.document_id)
      await queryClient.cancelQueries({ queryKey: spansPrefix })
      const optimisticSpanId = -Date.now()
      const optimisticSpan: Span = {
        id: optimisticSpanId,
        document_id: payload.document_id,
        start_offset: payload.start_offset,
        end_offset: payload.end_offset,
        text: payload.text,
        created_at: new Date().toISOString(),
      }
      queryClient.setQueriesData<Span[]>({ queryKey: spansPrefix }, (current) => {
        if (!current) return current
        if (current.some((span) => span.start_offset === payload.start_offset && span.end_offset === payload.end_offset && span.text === payload.text)) {
          return current
        }
        return [optimisticSpan, ...current]
      })
      return { spansPrefix }
    },
    onError: (_error, _payload, context) => {
      if (!context) return
      queryClient.invalidateQueries({ queryKey: context.spansPrefix })
    },
    onSettled: async (_data, _error, payload) => {
      await queryClient.invalidateQueries({
        queryKey: knowledgeQueryKeys.documentSpansPrefix(payload.document_id),
      })
      await queryClient.invalidateQueries({
        queryKey: ["documents", payload.document_id, "entities"],
      })
      await queryClient.invalidateQueries({ queryKey: knowledgeQueryKeys.graph })
    },
  })
}

export function useCreateEventFromSpanMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (payload: CreateEventFromSpanPayload) => {
      try {
        return await createEventFromSpan(payload)
      } catch (error: unknown) {
        throw toAppError(error)
      }
    },
    retry: mutationRetry,
    onMutate: async (payload: CreateEventFromSpanPayload) => {
      const spansPrefix = knowledgeQueryKeys.documentSpansPrefix(payload.document_id)
      await queryClient.cancelQueries({ queryKey: spansPrefix })
      const optimisticSpanId = -Date.now()
      const optimisticSpan: Span = {
        id: optimisticSpanId,
        document_id: payload.document_id,
        start_offset: payload.start_offset,
        end_offset: payload.end_offset,
        text: payload.text,
        created_at: new Date().toISOString(),
      }
      queryClient.setQueriesData<Span[]>({ queryKey: spansPrefix }, (current) => {
        if (!current) return current
        if (current.some((span) => span.start_offset === payload.start_offset && span.end_offset === payload.end_offset && span.text === payload.text)) {
          return current
        }
        return [optimisticSpan, ...current]
      })
      return { spansPrefix }
    },
    onError: (_error, _payload, context) => {
      if (!context) return
      queryClient.invalidateQueries({ queryKey: context.spansPrefix })
    },
    onSettled: async (_data, _error, payload) => {
      await queryClient.invalidateQueries({
        queryKey: knowledgeQueryKeys.documentSpansPrefix(payload.document_id),
      })
      await queryClient.invalidateQueries({
        queryKey: ["documents", payload.document_id, "events"],
      })
      await queryClient.invalidateQueries({ queryKey: knowledgeQueryKeys.graph })
    },
  })
}

export function useCreateSpanMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (payload: CreateSpanPayload) => {
      try {
        return await createSpan(payload)
      } catch (error: unknown) {
        throw toAppError(error)
      }
    },
    retry: mutationRetry,
    onMutate: async (payload: CreateSpanPayload) => {
      const spansPrefix = knowledgeQueryKeys.documentSpansPrefix(payload.document_id)
      await queryClient.cancelQueries({ queryKey: spansPrefix })
      const optimisticSpanId = -Date.now()
      const optimisticSpan: Span = {
        id: optimisticSpanId,
        document_id: payload.document_id,
        start_offset: payload.start_offset,
        end_offset: payload.end_offset,
        text: payload.text,
        created_at: new Date().toISOString(),
      }
      queryClient.setQueriesData<Span[]>({ queryKey: spansPrefix }, (current) => {
        if (!current) return current
        if (current.some((span) => span.start_offset === payload.start_offset && span.end_offset === payload.end_offset && span.text === payload.text)) {
          return current
        }
        return [optimisticSpan, ...current]
      })
      return { spansPrefix }
    },
    onError: (_error, _payload, context) => {
      if (!context) return
      queryClient.invalidateQueries({ queryKey: context.spansPrefix })
    },
    onSettled: async (_data, _error, payload) => {
      await queryClient.invalidateQueries({
        queryKey: knowledgeQueryKeys.documentSpansPrefix(payload.document_id),
      })
    },
  })
}

export function useCreateLinkMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (payload: LinkCreate) => {
      try {
        return await createLink(payload)
      } catch (error: unknown) {
        throw toAppError(error)
      }
    },
    retry: mutationRetry,
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: knowledgeQueryKeys.graph })
    },
  })
}
