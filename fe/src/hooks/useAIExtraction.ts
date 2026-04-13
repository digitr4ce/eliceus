import { useState, useCallback, useRef } from "react"

import type { ExtractionResult } from "@/types"

// TODO: We will want to actually implement a celery worker and status polling for AI extractions.
export function useAIExtraction() {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [results, setResults] = useState<ExtractionResult | null>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const runExtraction = useCallback(
    async (
      runFn: (collectionId: number, documentPartId: number) => Promise<ExtractionResult>,
      collectionId: number,
      documentPartId: number,
    ) => {
      setIsLoading(true)
      setError(null)
      setResults(null)

      try {
        const result = await runFn(collectionId, documentPartId)
        setResults(result)
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "Unknown error occurred"
        setError(message)
      } finally {
        setIsLoading(false)
      }
    },
    [],
  )

  const clearResults = useCallback(() => {
    setResults(null)
    setError(null)
  }, [])

  return {
    isLoading,
    error,
    results,
    textareaRef,
    runExtraction,
    clearResults,
  }
}
