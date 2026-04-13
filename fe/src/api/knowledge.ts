import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { API_URL } from "./config"
import { fetchJson } from "./client"
import { AppError } from "./errors"
import type {
  Collection,
  CreateCollectionPayload,
  CreateDocumentPayload,
  CreateDocumentPartPayload,
  CreateEntityFromSpanPayload,
  CreateEventFromSpanPayload,
  Document,
  DocumentPart,
  DocumentWithParts,
  Entity,
  Event,
  ExtractionResult,
  GraphExport,
  LinkCreate,
  Span,
  UpdateCollectionPayload,
  UpdateDocumentPayload,
  UpdateDocumentPartPayload,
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
  allCollections: ["collections"] as const,
  allDocuments: ["documents"] as const,
  collectionDocuments: (collectionId: number) =>
    ["collections", collectionId, "documents"] as const,
  collectionEntities: (collectionId: number) =>
    ["collections", collectionId, "entities"] as const,
  collectionEvents: (collectionId: number) =>
    ["collections", collectionId, "events"] as const,
  documentParts: (documentId: number) =>
    ["documents", documentId, "parts"] as const,
  documentSpansPrefix: (documentId: number) =>
    ["documents", documentId, "spans"] as const,
  documentPartSpansPrefix: (partId: number) =>
    ["document-parts", partId, "spans"] as const,
  graph: ["graph"] as const,
}

// TODO: Move these functions instead of where they are used, unless they are used in multiple areas.

export async function listCollections(limit = 50, offset = 0): Promise<Collection[]> {
  return fetchJson<Collection[]>(
    `${API_URL}/collections?limit=${limit}&offset=${offset}`,
  )
}

export async function getCollection(id: number): Promise<Collection> {
  return fetchJson<Collection>(`${API_URL}/collections/${id}`)
}

export async function createCollection(
  payload: CreateCollectionPayload,
): Promise<Collection> {
  return fetchJson<Collection>(`${API_URL}/collections`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export async function updateCollection(
  id: number,
  payload: UpdateCollectionPayload,
): Promise<Collection> {
  return fetchJson<Collection>(`${API_URL}/collections/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  })
}

export async function createDocument(
  payload: CreateDocumentPayload,
): Promise<Document> {
  return fetchJson<Document>(`${API_URL}/documents`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export async function getDocument(id: number): Promise<DocumentWithParts> {
  return fetchJson<DocumentWithParts>(`${API_URL}/documents/${id}`)
}

export async function listDocuments(
  limit = 50,
  offset = 0,
): Promise<Document[]> {
  return fetchJson<Document[]>(
    `${API_URL}/documents?limit=${limit}&offset=${offset}`,
  )
}

export async function listCollectionDocuments(
  collectionId: number,
  limit = 50,
  offset = 0,
): Promise<Document[]> {
  return fetchJson<Document[]>(
    `${API_URL}/collections/${collectionId}/documents?limit=${limit}&offset=${offset}`,
  )
}

export async function updateDocument(
  id: number,
  payload: UpdateDocumentPayload,
): Promise<Document> {
  return fetchJson<Document>(`${API_URL}/documents/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  })
}

export async function uploadDocument(
  file: File,
  collectionId: number,
): Promise<Document> {
  const formData = new FormData()
  formData.append("file", file)
  const response = await fetch(
    `${API_URL}/documents/upload?collection_id=${collectionId}`,
    {
      method: "POST",
      body: formData,
    },
  )
  if (!response.ok) {
    const contentType = response.headers.get("content-type") ?? ""
    let detail = ""
    if (contentType.includes("application/json")) {
      try {
        const data = await response.json()
        detail = data.detail ?? ""
      } catch {
        detail = ""
      }
    } else {
      detail = await response.text()
    }
    throw AppError.api(response.status, detail)
  }
  return (await response.json()) as Document
}

export async function listDocumentParts(
  documentId: number,
  limit = 200,
  offset = 0,
): Promise<DocumentPart[]> {
  return fetchJson<DocumentPart[]>(
    `${API_URL}/documents/${documentId}/parts?limit=${limit}&offset=${offset}`,
  )
}

export async function createDocumentPart(
  documentId: number,
  payload: CreateDocumentPartPayload,
): Promise<DocumentPart> {
  return fetchJson<DocumentPart>(`${API_URL}/documents/${documentId}/parts`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export async function updateDocumentPart(
  partId: number,
  payload: UpdateDocumentPartPayload,
): Promise<DocumentPart> {
  return fetchJson<DocumentPart>(`${API_URL}/document-parts/${partId}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  })
}

export async function deleteDocumentPart(partId: number): Promise<void> {
  await fetchJson<void>(`${API_URL}/document-parts/${partId}`, {
    method: "DELETE",
  })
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

export async function createEntityFromSpan(
  payload: CreateEntityFromSpanPayload,
): Promise<Entity> {
  return fetchJson<Entity>(`${API_URL}/entities`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export async function listCollectionEntities(
  collectionId: number,
  limit = 500,
  offset = 0,
): Promise<Entity[]> {
  return fetchJson<Entity[]>(
    `${API_URL}/collections/${collectionId}/entities?limit=${limit}&offset=${offset}`,
  )
}

export async function listDocumentEntities(
  documentId: number,
  limit = 500,
  offset = 0,
): Promise<Entity[]> {
  return fetchJson<Entity[]>(
    `${API_URL}/documents/${documentId}/entities?limit=${limit}&offset=${offset}`,
  )
}

export async function createEventFromSpan(
  payload: CreateEventFromSpanPayload,
): Promise<Event> {
  return fetchJson<Event>(`${API_URL}/events`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export async function listCollectionEvents(
  collectionId: number,
  limit = 500,
  offset = 0,
): Promise<Event[]> {
  return fetchJson<Event[]>(
    `${API_URL}/collections/${collectionId}/events?limit=${limit}&offset=${offset}`,
  )
}

export async function listDocumentEvents(
  documentId: number,
  limit = 500,
  offset = 0,
): Promise<Event[]> {
  return fetchJson<Event[]>(
    `${API_URL}/documents/${documentId}/events?limit=${limit}&offset=${offset}`,
  )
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

export async function runExtraction(
  collectionId: number,
  documentPartId: number,
): Promise<ExtractionResult> {
  return fetchJson<ExtractionResult>(`${API_URL}/collections/${collectionId}/extract`, {
    method: "POST",
    body: JSON.stringify({ document_part_id: documentPartId }),
  })
}

export function useCollectionsQuery() {
  return useQuery({
    queryKey: knowledgeQueryKeys.allCollections,
    queryFn: async () => {
      try {
        return await listCollections(500, 0)
      } catch (error: unknown) {
        throw toAppError(error)
      }
    },
    retry: queryRetry,
  })
}

export function useCollectionDocumentsQuery(
  collectionId: number | null,
  limit = 50,
  offset = 0,
) {
  return useQuery({
    queryKey:
      collectionId === null
        ? ["collections", "none", "documents"]
        : knowledgeQueryKeys.collectionDocuments(collectionId),
    queryFn: () => {
      if (collectionId === null) return Promise.resolve([] as Document[])
      return listCollectionDocuments(collectionId, limit, offset)
    },
    enabled: collectionId !== null,
    retry: queryRetry,
  })
}

export function useCollectionEntitiesQuery(
  collectionId: number | null,
  limit = 500,
  offset = 0,
) {
  return useQuery({
    queryKey:
      collectionId === null
        ? ["collections", "none", "entities"]
        : knowledgeQueryKeys.collectionEntities(collectionId),
    queryFn: () => {
      if (collectionId === null) return Promise.resolve([] as Entity[])
      return listCollectionEntities(collectionId, limit, offset)
    },
    enabled: collectionId !== null,
    retry: queryRetry,
  })
}

export function useCollectionEventsQuery(
  collectionId: number | null,
  limit = 500,
  offset = 0,
) {
  return useQuery({
    queryKey:
      collectionId === null
        ? ["collections", "none", "events"]
        : knowledgeQueryKeys.collectionEvents(collectionId),
    queryFn: () => {
      if (collectionId === null) return Promise.resolve([] as Event[])
      return listCollectionEvents(collectionId, limit, offset)
    },
    enabled: collectionId !== null,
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

export function useDocumentPartsQuery(documentId: number | null) {
  return useQuery({
    queryKey:
      documentId === null
        ? ["documents", "none", "parts"]
        : knowledgeQueryKeys.documentParts(documentId),
    queryFn: () => {
      if (documentId === null) return Promise.resolve([] as DocumentPart[])
      return listDocumentParts(documentId)
    },
    enabled: documentId !== null,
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
      if (documentId === null) return Promise.resolve([] as Entity[])
      return listDocumentEntities(documentId, limit, offset)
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
      if (documentId === null) return Promise.resolve([] as Event[])
      return listDocumentEvents(documentId, limit, offset)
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
        : knowledgeQueryKeys.documentSpansPrefix(documentId),
    queryFn: () => {
      if (documentId === null) return Promise.resolve([] as Span[])
      return listDocumentSpans(documentId, limit, offset)
    },
    enabled: documentId !== null,
    retry: queryRetry,
  })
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

export function useCreateCollectionMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (payload: CreateCollectionPayload) => {
      try {
        return await createCollection(payload)
      } catch (error: unknown) {
        throw toAppError(error)
      }
    },
    retry: mutationRetry,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: knowledgeQueryKeys.allCollections })
    },
  })
}

export function useUpdateCollectionMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, payload }: { id: number; payload: UpdateCollectionPayload }) => {
      try {
        return await updateCollection(id, payload)
      } catch (error: unknown) {
        throw toAppError(error)
      }
    },
    retry: mutationRetry,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: knowledgeQueryKeys.allCollections })
    },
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

export function useUpdateDocumentMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, payload }: { id: number; payload: UpdateDocumentPayload }) => {
      try {
        return await updateDocument(id, payload)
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

export function useUploadDocumentMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ file, collectionId }: { file: File; collectionId: number }) => {
      try {
        return await uploadDocument(file, collectionId)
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

export function useCreateDocumentPartMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ documentId, payload }: { documentId: number; payload: CreateDocumentPartPayload }) => {
      try {
        return await createDocumentPart(documentId, payload)
      } catch (error: unknown) {
        throw toAppError(error)
      }
    },
    retry: mutationRetry,
    onSuccess: async (_data, variables) => {
      await queryClient.invalidateQueries({
        queryKey: knowledgeQueryKeys.documentParts(variables.documentId),
      })
    },
  })
}

export function useUpdateDocumentPartMutation() {
  return useMutation({
    mutationFn: async ({ partId, payload }: { partId: number; payload: UpdateDocumentPartPayload }) => {
      try {
        return await updateDocumentPart(partId, payload)
      } catch (error: unknown) {
        throw toAppError(error)
      }
    },
    retry: mutationRetry,
  })
}

export function useDeleteDocumentPartMutation() {
  return useMutation({
    mutationFn: async (partId: number) => {
      try {
        await deleteDocumentPart(partId)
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
    onSettled: async () => {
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
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: knowledgeQueryKeys.graph })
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

export function useRunExtractionMutation() {
  return useMutation({
    mutationFn: async ({ collectionId, documentPartId }: { collectionId: number; documentPartId: number }) => {
      try {
        return await runExtraction(collectionId, documentPartId)
      } catch (error: unknown) {
        throw toAppError(error)
      }
    },
    retry: mutationRetry,
  })
}
