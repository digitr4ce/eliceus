import { useCallback, useRef, useState } from "react"

import { streamExtraction } from "@/api/sse"
import type { ExtractionResult } from "@/types"

type UseExtractionStreamReturn = {
  streamText: string
  isStreaming: boolean
  streamError: string | null
  streamResults: ExtractionResult | null
  runStream: (collectionId: number, documentPartId: number) => void
  reset: () => void
}

export function useExtractionStream(): UseExtractionStreamReturn {
  const [streamText, setStreamText] = useState("")
  const [isStreaming, setIsStreaming] = useState(false)
  const [streamError, setStreamError] = useState<string | null>(null)
  const [streamResults, setStreamResults] = useState<ExtractionResult | null>(null)
  const abortRef = useRef(false)

  const runStream = useCallback((collectionId: number, documentPartId: number) => {
    setStreamText("")
    setStreamError(null)
    setStreamResults(null)
    setIsStreaming(true)
    abortRef.current = false

    void streamExtraction(collectionId, documentPartId, {
      onToken: (text) => {
        setStreamText((prev) => prev + text)
      },
      onResult: (data) => {
        try {
          const parsed = JSON.parse(data) as ExtractionResult
          setStreamResults(parsed)
        } catch {
          // TODO: We should also log the errors
          // Ignore parse errors — error will be shown separately if present
        }
      },
      onError: (message) => {
        setStreamError(message)
        setIsStreaming(false)
      },
      onDone: () => {
        setIsStreaming(false)
      },
    })
  }, [])

  const reset = useCallback(() => {
    abortRef.current = true
    setStreamText("")
    setStreamError(null)
    setStreamResults(null)
    setIsStreaming(false)
  }, [])

  return { streamText, isStreaming, streamError, streamResults, runStream, reset }
}
