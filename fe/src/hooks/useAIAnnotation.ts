import { useState, useCallback, useRef } from "react"

import {
  useAIConfigQuery,
  useSaveAIConfigMutation,
  useRunExtractionMutation,
} from "@/api/knowledge"
import type { AIConfigRead, AIConfigUpdate, ExtractionResult, PromptConfig } from "@/types"

export function useAIAnnotation(documentId: number | null) {
  const [prompt, setPrompt] = useState("")
  const [results, setResults] = useState<ExtractionResult | null>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const configQuery = useAIConfigQuery(documentId)
  const saveConfigMutation = useSaveAIConfigMutation()
  const extractionMutation = useRunExtractionMutation()

  const config: AIConfigRead | null = configQuery.data ?? null

  const promptConfig: PromptConfig = {
    entityTypes: config?.entity_types ?? ["Person", "Organization", "Location", "Date", "Concept"],
    eventTypes: config?.event_types ?? ["Action", "Interaction", "Change"],
    instructions: config?.instructions ?? "Extract all relevant entities and events from the document. Be precise with offsets.",
  }

  const isLoading = extractionMutation.isPending
  const error = extractionMutation.error
    ? extractionMutation.error instanceof Error
      ? extractionMutation.error.message
      : "Extraction failed"
    : null

  const updateConfig = useCallback((updates: AIConfigUpdate) => {
    if (!documentId) return
    saveConfigMutation.mutate({ documentId, payload: updates })
  }, [documentId, saveConfigMutation])

  const updatePromptConfig = useCallback((updates: AIConfigUpdate) => {
    if (!documentId) return
    saveConfigMutation.mutate({ documentId, payload: updates })
  }, [documentId, saveConfigMutation])

  const addEntityType = useCallback((type: string) => {
    if (!documentId || !config) return
    if (config.entity_types.includes(type)) return
    saveConfigMutation.mutate({
      documentId,
      payload: { entity_types: [...config.entity_types, type] },
    })
  }, [documentId, config, saveConfigMutation])

  const removeEntityType = useCallback((type: string) => {
    if (!documentId || !config) return
    saveConfigMutation.mutate({
      documentId,
      payload: { entity_types: config.entity_types.filter((t) => t !== type) },
    })
  }, [documentId, config, saveConfigMutation])

  const addEventType = useCallback((type: string) => {
    if (!documentId || !config) return
    if (config.event_types.includes(type)) return
    saveConfigMutation.mutate({
      documentId,
      payload: { event_types: [...config.event_types, type] },
    })
  }, [documentId, config, saveConfigMutation])

  const removeEventType = useCallback((type: string) => {
    if (!documentId || !config) return
    saveConfigMutation.mutate({
      documentId,
      payload: { event_types: config.event_types.filter((t) => t !== type) },
    })
  }, [documentId, config, saveConfigMutation])

  const insertAtCursor = useCallback((text: string) => {
    const textarea = textareaRef.current
    if (!textarea) {
      setPrompt((prev) => prev + text)
      return
    }
    const start = textarea.selectionStart
    const end = textarea.selectionEnd
    const before = prompt.slice(0, start)
    const after = prompt.slice(end)
    const newPrompt = before + text + after
    setPrompt(newPrompt)
    setTimeout(() => {
      textarea.focus()
      const newPos = start + text.length
      textarea.setSelectionRange(newPos, newPos)
    }, 0)
  }, [prompt])

  const savePromptTemplate = useCallback((template: string) => {
    if (!documentId) return
    saveConfigMutation.mutate({ documentId, payload: { prompt_template: template } })
  }, [documentId, saveConfigMutation])

  const runExtraction = useCallback(async () => {
    if (!documentId) return
    setResults(null)
    try {
      const result = await extractionMutation.mutateAsync(documentId)
      setResults(result)
    } catch {
      // error is available via extractionMutation.error
    }
  }, [documentId, extractionMutation])

  const effectivePrompt = prompt || config?.prompt_template || ""

  return {
    config,
    promptConfig,
    prompt: effectivePrompt,
    setPrompt,
    savePromptTemplate,
    isLoading,
    error,
    results,
    textareaRef,
    updateConfig,
    updatePromptConfig,
    addEntityType,
    removeEntityType,
    addEventType,
    removeEventType,
    insertAtCursor,
    runExtraction,
  }
}
