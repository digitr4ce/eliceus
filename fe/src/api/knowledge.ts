import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { API_URL } from "./config"
import { fetchJson } from "./client"
import { AppError } from "./errors"
import type {
  AliasInfo,
  Annotation,
  Collection,
  CreateCollectionPayload,
  CreateDocumentPayload,
  CreateDocumentPartPayload,
  CreateEntityFromSpanPayload,
  CreateEventFromSpanPayload,
  CypherQueryRequest,
  CypherQueryResponse,
  Document,
  DocumentEmbeddingStatus,
  DocumentPart,
  DocumentWithParts,
  EmbeddingStatus,
  Entity,
  EntityFollowUpBatchResponse,
  Event,
  ExtractionResult,
  ExtractionSaveSummary,
  GraphExport,
  Link,
  LinkCreate,
  PartEmbeddingStatus,
  SemanticSearchResult,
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
  collectionRelations: (collectionId: number) =>
    ["collections", collectionId, "relations"] as const,
  documentParts: (documentId: number) =>
    ["documents", documentId, "parts"] as const,
  documentSpansPrefix: (documentId: number) =>
    ["documents", documentId, "spans"] as const,
  documentPartSpansPrefix: (partId: number) =>
    ["document-parts", partId, "spans"] as const,
  documentAnnotations: (documentId: number) =>
    ["documents", documentId, "annotations"] as const,
  partAnnotations: (partId: number) =>
    ["document-parts", partId, "annotations"] as const,
  graph: ["graph"] as const,
  embeddingStatus: (collectionId: number) =>
    ["collections", collectionId, "embeddings", "status"] as const,
  documentEmbeddingStatus: (collectionId: number) =>
    ["collections", collectionId, "embeddings", "documents"] as const,
  partEmbeddingStatus: (collectionId: number, documentId: number) =>
    ["collections", collectionId, "embeddings", "documents", documentId, "parts"] as const,
  semanticSearch: (collectionId: number) =>
    ["collections", collectionId, "semantic-search"] as const,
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

export async function listCollectionRelations(
  collectionId: number,
  limit = 500,
  offset = 0,
): Promise<Link[]> {
  return fetchJson<Link[]>(
    `${API_URL}/links/collections/${collectionId}?limit=${limit}&offset=${offset}`,
  )
}

export async function deleteLink(
  from_type: string,
  from_id: number,
  to_type: string,
  to_id: number,
  relation: string,
): Promise<void> {
  const params = new URLSearchParams({
    from_type,
    from_id: String(from_id),
    to_type,
    to_id: String(to_id),
    relation,
  })
  return fetchJson<void>(`${API_URL}/links?${params.toString()}`, {
    method: "DELETE",
  })
}

export async function getGraph(params?: { collection_id?: number; document_id?: number }): Promise<GraphExport> {
  const qs = new URLSearchParams()
  if (params?.collection_id) qs.set("collection_id", String(params.collection_id))
  if (params?.document_id) qs.set("document_id", String(params.document_id))
  const url = qs.size ? `${API_URL}/graph?${qs.toString()}` : `${API_URL}/graph`
  return fetchJson<GraphExport>(url)
}

export async function runCypherQuery(
  query: string,
  params?: Record<string, unknown>,
): Promise<CypherQueryResponse> {
  const payload: CypherQueryRequest = { query, params: params ?? {} }
  return fetchJson<CypherQueryResponse>(`${API_URL}/graph/cypher`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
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

export async function listDocumentAnnotations(
  documentId: number,
): Promise<Annotation[]> {
  return fetchJson<Annotation[]>(
    `${API_URL}/annotations/documents/${documentId}`,
  )
}

export async function listPartAnnotations(
  partId: number,
): Promise<Annotation[]> {
  return fetchJson<Annotation[]>(
    `${API_URL}/annotations/document-parts/${partId}`,
  )
}

export async function updateEntity(
  id: number,
  payload: { label?: string; type?: string; properties?: Record<string, unknown> },
): Promise<Entity> {
  return fetchJson<Entity>(`${API_URL}/entities/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  })
}

export async function deleteEntity(id: number): Promise<void> {
  await fetchJson<void>(`${API_URL}/entities/${id}`, {
    method: "DELETE",
  })
}

export async function updateEvent(
  id: number,
  payload: { label?: string; type?: string; properties?: Record<string, unknown> },
): Promise<Event> {
  return fetchJson<Event>(`${API_URL}/events/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  })
}

export async function updateSpan(
  id: number,
  payload: { start_offset?: number; end_offset?: number; text?: string },
): Promise<Span> {
  return fetchJson<Span>(`${API_URL}/spans/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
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

export function useGraphQuery(filters?: { collection_id?: number | null; document_id?: number | null }) {
  const queryKey = filters?.document_id != null
    ? ["graph", "document", filters.document_id]
    : filters?.collection_id != null
      ? ["graph", "collection", filters.collection_id]
      : knowledgeQueryKeys.graph
  return useQuery({
    queryKey,
    queryFn: async () => {
      try {
        return await getGraph({
          collection_id: filters?.collection_id ?? undefined,
          document_id: filters?.document_id ?? undefined,
        })
      } catch (error: unknown) {
        throw toAppError(error)
      }
    },
    retry: queryRetry,
  })
}

export function useCypherQueryMutation() {
  return useMutation({
    mutationFn: async ({ query, params }: { query: string; params?: Record<string, unknown> }) => {
      try {
        return await runCypherQuery(query, params)
      } catch (error: unknown) {
        throw toAppError(error)
      }
    },
    retry: mutationRetry,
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
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ partId, payload }: { partId: number; payload: UpdateDocumentPartPayload }) => {
      try {
        return await updateDocumentPart(partId, payload)
      } catch (error: unknown) {
        throw toAppError(error)
      }
    },
    retry: mutationRetry,
    onSuccess: async (updatedPart) => {
      await queryClient.invalidateQueries({
        queryKey: knowledgeQueryKeys.documentParts(updatedPart.document_id),
      })
    },
  })
}

export function useDeleteDocumentPartMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ partId }: { partId: number; documentId: number }) => {
      try {
        await deleteDocumentPart(partId)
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
      await queryClient.invalidateQueries({ queryKey: ["documents"], predicate: (q) => q.queryKey.includes("annotations") })
      await queryClient.invalidateQueries({ queryKey: ["document-parts"], predicate: (q) => q.queryKey.includes("annotations") })
      await queryClient.invalidateQueries({
        predicate: (query) => {
          const key = query.queryKey
          // TODO: This condition looks at least SLIGHTLY odd. Also all the other such conditions in this file.
          return Array.isArray(key) && key.length === 3 && key[0] === "collections" && (key[2] === "entities" || key[2] === "events")
        },
      })
      await queryClient.invalidateQueries({ queryKey: knowledgeQueryKeys.allCollections })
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
      await queryClient.invalidateQueries({ queryKey: ["documents"], predicate: (q) => q.queryKey.includes("annotations") })
      await queryClient.invalidateQueries({ queryKey: ["document-parts"], predicate: (q) => q.queryKey.includes("annotations") })
      await queryClient.invalidateQueries({
        predicate: (query) => {
          const key = query.queryKey
          return Array.isArray(key) && key.length === 3 && key[0] === "collections" && (key[2] === "entities" || key[2] === "events")
        },
      })
      await queryClient.invalidateQueries({ queryKey: knowledgeQueryKeys.allCollections })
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
      await queryClient.invalidateQueries({
        predicate: (query) => {
          const key = query.queryKey
          return Array.isArray(key) && key.length === 3 && key[0] === "collections" && key[2] === "relations"
        },
      })
    },
  })
}

export function useCollectionRelationsQuery(collectionId: number | null) {
  return useQuery({
    queryKey:
      collectionId === null
        ? ["collections", "none", "relations"]
        : knowledgeQueryKeys.collectionRelations(collectionId),
    queryFn: () => {
      if (collectionId === null) return Promise.resolve([] as Link[])
      return listCollectionRelations(collectionId)
    },
    enabled: collectionId !== null,
    retry: queryRetry,
  })
}

export function useDeleteLinkMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (params: { from_type: string; from_id: number; to_type: string; to_id: number; relation: string }) => {
      try {
        return await deleteLink(params.from_type, params.from_id, params.to_type, params.to_id, params.relation)
      } catch (error: unknown) {
        throw toAppError(error)
      }
    },
    retry: mutationRetry,
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: knowledgeQueryKeys.graph })
      await queryClient.invalidateQueries({
        predicate: (query) => {
          const key = query.queryKey
          return Array.isArray(key) && key.length === 3 && key[0] === "collections" && key[2] === "relations"
        },
      })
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

export async function saveExtraction(
  collectionId: number,
  payload: {
    document_part_id: number
    entities: Array<{ label: string; type: string; start_offset: number; end_offset: number }>
    events: Array<{ label: string; type: string; start_offset: number; end_offset: number }>
    relations: Array<{ source: string; target: string; relation: string }>
  },
): Promise<ExtractionSaveSummary> {
  return fetchJson(`${API_URL}/collections/${collectionId}/extract/save`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export async function runEntityFollowUp(
  collectionId: number,
  documentPartId: number,
  eventIds: number[],
): Promise<EntityFollowUpBatchResponse> {
  return fetchJson(`${API_URL}/collections/${collectionId}/extract/entity-follow-up`, {
    method: "POST",
    body: JSON.stringify({ document_part_id: documentPartId, event_ids: eventIds }),
  })
}

export function useEntityFollowUpMutation(collectionId: number | null) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ documentPartId, eventIds }: { documentPartId: number; eventIds: number[] }) => {
      if (!collectionId) throw new Error("No collection selected")
      try {
        return await runEntityFollowUp(collectionId, documentPartId, eventIds)
      } catch (error: unknown) {
        throw toAppError(error)
      }
    },
    retry: mutationRetry,
    onSuccess: async () => {
      if (collectionId) {
        await queryClient.invalidateQueries({ queryKey: knowledgeQueryKeys.collectionEntities(collectionId) })
        await queryClient.invalidateQueries({ queryKey: knowledgeQueryKeys.collectionEvents(collectionId) })
        await queryClient.invalidateQueries({ queryKey: knowledgeQueryKeys.collectionRelations(collectionId) })
      }
      await queryClient.invalidateQueries({ queryKey: ["documents"], predicate: (q) => q.queryKey.includes("annotations") })
      await queryClient.invalidateQueries({ queryKey: ["document-parts"], predicate: (q) => q.queryKey.includes("annotations") })
      await queryClient.invalidateQueries({ queryKey: knowledgeQueryKeys.graph })
      await queryClient.invalidateQueries({ queryKey: knowledgeQueryKeys.allCollections })
    },
  })
}

export function useSaveExtractionMutation(collectionId: number | null) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (payload: Omit<Parameters<typeof saveExtraction>[1], 'document_part_id'> & { document_part_id: number }) => {
      if (!collectionId) throw new Error("No collection selected")
      try {
        return await saveExtraction(collectionId, payload)
      } catch (error: unknown) {
        throw toAppError(error)
      }
    },
    retry: mutationRetry,
    onSuccess: async () => {
      if (collectionId) {
        await queryClient.invalidateQueries({ queryKey: knowledgeQueryKeys.collectionEntities(collectionId) })
        await queryClient.invalidateQueries({ queryKey: knowledgeQueryKeys.collectionEvents(collectionId) })
        await queryClient.invalidateQueries({ queryKey: knowledgeQueryKeys.collectionRelations(collectionId) })
      }
      await queryClient.invalidateQueries({ queryKey: ["documents"], predicate: (q) => q.queryKey.includes("annotations") })
      await queryClient.invalidateQueries({ queryKey: ["document-parts"], predicate: (q) => q.queryKey.includes("annotations") })
      await queryClient.invalidateQueries({ queryKey: knowledgeQueryKeys.graph })
      await queryClient.invalidateQueries({ queryKey: knowledgeQueryKeys.allCollections })
    },
  })
}

export function useDocumentAnnotationsQuery(documentId: number | null) {
  return useQuery({
    queryKey:
      documentId === null
        ? ["documents", "none", "annotations"]
        : knowledgeQueryKeys.documentAnnotations(documentId),
    queryFn: () => {
      if (documentId === null) return Promise.resolve([] as Annotation[])
      return listDocumentAnnotations(documentId)
    },
    enabled: documentId !== null,
    retry: queryRetry,
    // TODO: Locally, whatever, but otherwise staleTime 0 might be a bit much.
    staleTime: 0,
  })
}

export function usePartAnnotationsQuery(partId: number | null) {
  return useQuery({
    queryKey:
      partId === null
        ? ["document-parts", "none", "annotations"]
        : knowledgeQueryKeys.partAnnotations(partId),
    queryFn: () => {
      if (partId === null) return Promise.resolve([] as Annotation[])
      return listPartAnnotations(partId)
    },
    enabled: partId !== null,
    retry: queryRetry,
  })
}

export function useUpdateEntityMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, payload }: { id: number; payload: { label?: string; type?: string; properties?: Record<string, unknown> } }) => {
      try {
        return await updateEntity(id, payload)
      } catch (error: unknown) {
        throw toAppError(error)
      }
    },
    retry: mutationRetry,
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: knowledgeQueryKeys.graph })
      await queryClient.invalidateQueries({ queryKey: ["documents"], predicate: (q) => q.queryKey.includes("annotations") })
      await queryClient.invalidateQueries({ queryKey: ["document-parts"], predicate: (q) => q.queryKey.includes("annotations") })
    },
  })
}

export function useUpdateEventMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, payload }: { id: number; payload: { label?: string; type?: string; properties?: Record<string, unknown>; involved_entity_ids?: number[] } }) => {
      try {
        return await updateEvent(id, payload)
      } catch (error: unknown) {
        throw toAppError(error)
      }
    },
    retry: mutationRetry,
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: ["collections"] })
      await queryClient.invalidateQueries({ queryKey: knowledgeQueryKeys.graph })
      await queryClient.invalidateQueries({ queryKey: ["documents"], predicate: (q) => q.queryKey.includes("annotations") })
      await queryClient.invalidateQueries({ queryKey: ["document-parts"], predicate: (q) => q.queryKey.includes("annotations") })
    },
  })
}

export function useDeleteEntityMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: number) => {
      try {
        await deleteEntity(id)
      } catch (error: unknown) {
        throw toAppError(error)
      }
    },
    retry: mutationRetry,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: knowledgeQueryKeys.graph })
    },
  })
}

export function useUpdateSpanMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, payload }: { id: number; payload: { start_offset?: number; end_offset?: number; text?: string } }) => {
      try {
        return await updateSpan(id, payload)
      } catch (error: unknown) {
        throw toAppError(error)
      }
    },
    retry: mutationRetry,
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: ["documents"], predicate: (q) => q.queryKey.includes("annotations") })
      await queryClient.invalidateQueries({ queryKey: ["document-parts"], predicate: (q) => q.queryKey.includes("annotations") })
    },
  })
}

export async function createEntityAlias(
  entityId: number,
  mainEntityId: number,
): Promise<void> {
  await fetchJson<void>(`${API_URL}/entities/${entityId}/alias`, {
    method: "POST",
    body: JSON.stringify({ main_entity_id: mainEntityId }),
  })
}

export async function deleteEntityAlias(entityId: number): Promise<void> {
  await fetchJson<void>(`${API_URL}/entities/${entityId}/alias`, {
    method: "DELETE",
  })
}

export async function getEntityAliases(entityId: number): Promise<AliasInfo> {
  return fetchJson<AliasInfo>(`${API_URL}/entities/${entityId}/aliases`)
}

export function useCreateEntityAliasMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ entityId, mainEntityId }: { entityId: number; mainEntityId: number }) => {
      try {
        return await createEntityAlias(entityId, mainEntityId)
      } catch (error: unknown) {
        throw toAppError(error)
      }
    },
    retry: mutationRetry,
    onSettled: async (_data, _error, variables) => {
      await queryClient.invalidateQueries({ queryKey: ["entities", variables.entityId, "aliases"] })
      await queryClient.invalidateQueries({ queryKey: ["entities", variables.mainEntityId, "aliases"] })
      await queryClient.invalidateQueries({ queryKey: ["documents"], predicate: (q) => q.queryKey.includes("annotations") })
      await queryClient.invalidateQueries({ queryKey: ["document-parts"], predicate: (q) => q.queryKey.includes("annotations") })
    },
  })
}

export function useDeleteEntityAliasMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (entityId: number) => {
      try {
        return await deleteEntityAlias(entityId)
      } catch (error: unknown) {
        throw toAppError(error)
      }
    },
    retry: mutationRetry,
    onSettled: async (_data, _error, entityId) => {
      await queryClient.invalidateQueries({ queryKey: ["entities", entityId, "aliases"] })
      await queryClient.invalidateQueries({ queryKey: ["documents"], predicate: (q) => q.queryKey.includes("annotations") })
      await queryClient.invalidateQueries({ queryKey: ["document-parts"], predicate: (q) => q.queryKey.includes("annotations") })
    },
  })
}

export function useEntityAliasesQuery(entityId: number | null) {
  return useQuery({
    queryKey: entityId === null ? ["entities", "none", "aliases"] : ["entities", entityId, "aliases"],
    queryFn: () => {
      if (entityId === null) return Promise.resolve({ main: null, nicknames: [] } as AliasInfo)
      return getEntityAliases(entityId)
    },
    enabled: entityId !== null,
    retry: queryRetry,
  })
}

export async function listEntityEvents(
  entityId: number,
  limit = 500,
  offset = 0,
): Promise<Event[]> {
  return fetchJson<Event[]>(
    `${API_URL}/entities/${entityId}/events?limit=${limit}&offset=${offset}`,
  )
}

export function useEntityEventsQuery(entityId: number | null) {
  return useQuery({
    queryKey: entityId === null ? ["entities", "none", "events"] : ["entities", entityId, "events"],
    queryFn: () => {
      if (entityId === null) return Promise.resolve([] as Event[])
      return listEntityEvents(entityId)
    },
    enabled: entityId !== null,
    retry: queryRetry,
  })
}

export async function getEmbeddingStatus(
  collectionId: number,
): Promise<EmbeddingStatus> {
  return fetchJson<EmbeddingStatus>(
    `${API_URL}/collections/${collectionId}/embeddings/status`,
  )
}

export function useEmbeddingStatusQuery(collectionId: number | null) {
  return useQuery({
    queryKey: collectionId === null
      ? ["collections", "none", "embeddings", "status"]
      : knowledgeQueryKeys.embeddingStatus(collectionId),
    queryFn: () => {
      if (collectionId === null) {
        return Promise.resolve({ total: 0, embedded: 0, errored: 0, remaining: 0 } as EmbeddingStatus)
      }
      return getEmbeddingStatus(collectionId)
    },
    enabled: collectionId !== null,
    retry: queryRetry,
  })
}

interface GenerateEmbeddingsVars {
  collectionId: number
  documentIds?: number[] | null
  partIds?: number[] | null
}

export function useGenerateEmbeddingsMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ collectionId, documentIds, partIds }: GenerateEmbeddingsVars) => {
      const response = await fetch(`${API_URL}/collections/${collectionId}/embeddings/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          document_ids: documentIds ?? null,
          part_ids: partIds ?? null,
        }),
      })
      if (!response.ok) {
        const body = await response.json().catch(() => null)
        throw new Error(body?.detail ?? "Failed to generate embeddings")
      }
      return response.json() as Promise<{ processed: number; total: number; embedded: number; errored: number; remaining: number }>
    },
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({
        queryKey: knowledgeQueryKeys.embeddingStatus(vars.collectionId),
      })
    },
    retry: mutationRetry,
  })
}

interface SemanticSearchVars {
  collectionId: number
  query: string
  topK?: number
  documentId?: number | null
}

export function useSemanticSearchMutation() {
  return useMutation({
    mutationFn: async ({ collectionId, query, topK, documentId }: SemanticSearchVars) => {
      const response = await fetch(`${API_URL}/collections/${collectionId}/semantic-search`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query,
          top_k: topK ?? 5,
          document_id: documentId ?? null,
        }),
      })
      if (!response.ok) {
        const body = await response.json().catch(() => null)
        throw new Error(body?.detail ?? "Semantic search failed")
      }
      const data = await response.json() as { results: SemanticSearchResult[] }
      return data.results
    },
    retry: mutationRetry,
  })
}

export async function getDocumentEmbeddingStatus(
  collectionId: number,
): Promise<DocumentEmbeddingStatus[]> {
  const response = await fetchJson<{ documents: DocumentEmbeddingStatus[] }>(
    `${API_URL}/collections/${collectionId}/embeddings/documents`,
  )
  return response.documents
}

export function useDocumentEmbeddingStatusQuery(collectionId: number | null) {
  return useQuery({
    queryKey: collectionId === null
      ? ["collections", "none", "embeddings", "documents"]
      : knowledgeQueryKeys.documentEmbeddingStatus(collectionId),
    queryFn: () => {
      if (collectionId === null) {
        return Promise.resolve([] as DocumentEmbeddingStatus[])
      }
      return getDocumentEmbeddingStatus(collectionId)
    },
    enabled: collectionId !== null,
    retry: queryRetry,
  })
}

export async function getPartEmbeddingStatus(
  collectionId: number,
  documentId: number,
): Promise<PartEmbeddingStatus[]> {
  const response = await fetchJson<{ parts: PartEmbeddingStatus[] }>(
    `${API_URL}/collections/${collectionId}/embeddings/documents/${documentId}/parts`,
  )
  return response.parts
}

export function usePartEmbeddingStatusQuery(collectionId: number | null, documentId: number | null) {
  return useQuery({
    queryKey: collectionId === null || documentId === null
      ? ["collections", "none", "embeddings", "documents", "none", "parts"]
      : knowledgeQueryKeys.partEmbeddingStatus(collectionId, documentId),
    queryFn: () => {
      if (collectionId === null || documentId === null) {
        return Promise.resolve([] as PartEmbeddingStatus[])
      }
      return getPartEmbeddingStatus(collectionId, documentId)
    },
    enabled: collectionId !== null && documentId !== null,
    retry: queryRetry,
  })
}
