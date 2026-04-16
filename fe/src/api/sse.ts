import { API_URL } from "./config"

type StreamCallbacks = {
  onToken: (text: string) => void
  onResult: (data: string) => void
  onError: (message: string) => void
  onDone: () => void
}

export async function streamExtraction(
  collectionId: number,
  documentPartId: number,
  callbacks: StreamCallbacks,
): Promise<void> {
  const response = await fetch(
    `${API_URL}/collections/${collectionId}/extract/stream`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ document_part_id: documentPartId }),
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
    callbacks.onError(detail || `HTTP ${response.status}`)
    return
  }

  const reader = response.body?.getReader()
  if (!reader) {
    callbacks.onError("Response body is not readable")
    return
  }

  const decoder = new TextDecoder()
  let buffer = ""

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split("\n")
      buffer = lines.pop() ?? ""

      for (const line of lines) {
        if (line.startsWith("data: ")) {
          const raw = line.slice(6).trim()
          if (!raw) continue
          try {
            const event = JSON.parse(raw) as {
              type: string
              data: string
            }
            // TODO: I doubt this is the best way to handle the server events
            switch (event.type) {
              case "token":
                callbacks.onToken(event.data)
                break
              case "result":
                callbacks.onResult(event.data)
                break
              case "error":
                callbacks.onError(event.data)
                break
              case "done":
                callbacks.onDone()
                break
            }
          } catch {
            // Skip malformed SSE events
          }
        }
      }
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : "Stream interrupted"
    callbacks.onError(message)
  } finally {
    reader.releaseLock()
  }
}
