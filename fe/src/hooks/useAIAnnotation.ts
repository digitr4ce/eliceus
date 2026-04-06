import { useState, useCallback, useRef } from "react"

export type AIConfig = {
  endpoint: string
  apiKey: string
  model: string
}

export type ExtractionResult = {
  entities: Array<{
    label: string
    type: string
    start_offset: number
    end_offset: number
  }>
  events: Array<{
    label: string
    type: string
    start_offset: number
    end_offset: number
  }>
  relations: Array<{
    source: string
    target: string
    relation: string
  }>
}

export type PromptConfig = {
  entityTypes: string[]
  eventTypes: string[]
  instructions: string
}

const DEFAULT_CONFIG: AIConfig = {
  endpoint: "",
  apiKey: "",
  model: "gpt-4o",
}

const DEFAULT_PROMPT = `You are a knowledge graph extraction assistant. Analyze the document below and extract entities, events, and their relationships.

## Entity Types to Extract
{{entity_types}}

## Event Types to Extract
{{event_types}}

## Instructions
{{instructions}}

## Document
{{document}}

## Output Format
Return a JSON object with this exact structure:
{
  "entities": [
    {"label": "extracted text", "type": "entity type", "start_offset": 0, "end_offset": 0}
  ],
  "events": [
    {"label": "extracted text", "type": "event type", "start_offset": 0, "end_offset": 0}
  ],
  "relations": [
    {"source": "entity or event label", "target": "entity or event label", "relation": "relation type"}
  ]
}

Rules:
- start_offset and end_offset are character positions in the document text (0-indexed)
- Only extract types listed above
- Be precise with text boundaries
- If no items found for a category, return an empty array`

const DEFAULT_PROMPT_CONFIG: PromptConfig = {
  entityTypes: ["Person", "Organization", "Location", "Date", "Concept"],
  eventTypes: ["Action", "Interaction", "Change"],
  instructions: "Extract all relevant entities and events from the document. Be precise with offsets.",
}

// TODO: Move these to hashed BE fields
const CONFIG_STORAGE_KEY = "eliceus-ai-config"
const PROMPT_CONFIG_STORAGE_KEY = "eliceus-prompt-config"

function loadConfig(): AIConfig {
  try {
    const stored = localStorage.getItem(CONFIG_STORAGE_KEY)
    if (stored) return { ...DEFAULT_CONFIG, ...JSON.parse(stored) }
  } catch {
    // ignore
  }
  return DEFAULT_CONFIG
}

function saveConfig(config: AIConfig): void {
  localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(config))
}

function loadPromptConfig(): PromptConfig {
  try {
    const stored = localStorage.getItem(PROMPT_CONFIG_STORAGE_KEY)
    if (stored) return { ...DEFAULT_PROMPT_CONFIG, ...JSON.parse(stored) }
  } catch {
    // ignore
  }
  return DEFAULT_PROMPT_CONFIG
}

function savePromptConfig(config: PromptConfig): void {
  localStorage.setItem(PROMPT_CONFIG_STORAGE_KEY, JSON.stringify(config))
}

export function useAIAnnotation(documentBody: string | undefined) {
  const [config, setConfig] = useState<AIConfig>(loadConfig)
  const [promptConfig, setPromptConfig] = useState<PromptConfig>(loadPromptConfig)
  const [prompt, setPrompt] = useState(DEFAULT_PROMPT)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [results, setResults] = useState<ExtractionResult | null>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const updateConfig = useCallback((updates: Partial<AIConfig>) => {
    setConfig((prev) => {
      const next = { ...prev, ...updates }
      saveConfig(next)
      return next
    })
  }, [])

  const updatePromptConfig = useCallback((updates: Partial<PromptConfig>) => {
    setPromptConfig((prev) => {
      const next = { ...prev, ...updates }
      savePromptConfig(next)
      return next
    })
  }, [])

  const addEntityType = useCallback((type: string) => {
    setPromptConfig((prev) => {
      if (prev.entityTypes.includes(type)) return prev
      const next = { ...prev, entityTypes: [...prev.entityTypes, type] }
      savePromptConfig(next)
      return next
    })
  }, [])

  const removeEntityType = useCallback((type: string) => {
    setPromptConfig((prev) => {
      const next = { ...prev, entityTypes: prev.entityTypes.filter((t) => t !== type) }
      savePromptConfig(next)
      return next
    })
  }, [])

  const addEventType = useCallback((type: string) => {
    setPromptConfig((prev) => {
      if (prev.eventTypes.includes(type)) return prev
      const next = { ...prev, eventTypes: [...prev.eventTypes, type] }
      savePromptConfig(next)
      return next
    })
  }, [])

  const removeEventType = useCallback((type: string) => {
    setPromptConfig((prev) => {
      const next = { ...prev, eventTypes: prev.eventTypes.filter((t) => t !== type) }
      savePromptConfig(next)
      return next
    })
  }, [])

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

  const buildFullPrompt = useCallback((customPrompt?: string): string => {
    const basePrompt = customPrompt || prompt
    const entityTypesList = promptConfig.entityTypes.length > 0
      ? promptConfig.entityTypes.map((t) => `- ${t}`).join("\n")
      : "- None specified"
    const eventTypesList = promptConfig.eventTypes.length > 0
      ? promptConfig.eventTypes.map((t) => `- ${t}`).join("\n")
      : "- None specified"
    const instructions = promptConfig.instructions || "Extract all relevant entities and events."
    const document = documentBody || "No document provided."

    return basePrompt
      .replace(/\{\{entity_types\}\}/g, entityTypesList)
      .replace(/\{\{event_types\}\}/g, eventTypesList)
      .replace(/\{\{instructions\}\}/g, instructions)
      .replace(/\{\{document\}\}/g, document)
  }, [prompt, promptConfig, documentBody])

  const runExtraction = useCallback(async () => {
    if (!config.endpoint || !config.apiKey) {
      setError("Please configure your API endpoint and key first.")
      return
    }

    setIsLoading(true)
    setError(null)
    setResults(null)

    const fullPrompt = buildFullPrompt()

    try {
      const response = await fetch(config.endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${config.apiKey}`,
        },
        body: JSON.stringify({
          model: config.model,
          messages: [
            {
              role: "system",
              content: "You are a knowledge graph extraction assistant. Always respond with valid JSON only, no markdown formatting or explanation.",
            },
            {
              role: "user",
              content: fullPrompt,
            },
          ],
          response_format: { type: "json_object" },
        }),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error?.message || `API request failed with status ${response.status}`)
      }

      const data = await response.json()
      const content = data.choices?.[0]?.message?.content

      if (!content) {
        throw new Error("No content in response")
      }

      let parsed: ExtractionResult
      try {
        parsed = JSON.parse(content)
      } catch {
        const jsonMatch = content.match(/\{[\s\S]*\}/)
        if (jsonMatch) {
          parsed = JSON.parse(jsonMatch[0])
        } else {
          throw new Error("Response is not valid JSON")
        }
      }

      setResults({
        entities: parsed.entities || [],
        events: parsed.events || [],
        relations: parsed.relations || [],
      })
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Unknown error occurred"
      setError(message)
    } finally {
      setIsLoading(false)
    }
  }, [config, buildFullPrompt])

  return {
    config,
    promptConfig,
    prompt,
    setPrompt,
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
