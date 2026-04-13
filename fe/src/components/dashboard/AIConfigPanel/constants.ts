export type { AIProvider } from "@/types"

// TODO: Update these constants with actual recent constants
export const PROVIDER_PRESETS: Record<
  string,
  {
    label: string
    endpoint: string
    model: string
    key_placeholder: string
    show_endpoint: boolean
  }
> = {
  openai_compatible: {
    label: "OpenAI",
    endpoint: "https://api.openai.com/v1/chat/completions",
    model: "gpt-4o",
    key_placeholder: "sk-...",
    show_endpoint: true,
  },
  openrouter: {
    label: "OpenRouter",
    endpoint: "https://openrouter.ai/api/v1/chat/completions",
    model: "openai/gpt-4o",
    key_placeholder: "sk-or-...",
    show_endpoint: true,
  },
  anthropic: {
    label: "Anthropic",
    endpoint: "",
    model: "claude-sonnet-4-5-20250929",
    key_placeholder: "sk-ant-...",
    show_endpoint: false,
  },
  google: {
    label: "Google Gemini",
    endpoint: "",
    model: "gemini-2.5-flash",
    key_placeholder: "AIza...",
    show_endpoint: false,
  },
  local_llama: {
    label: "Local (llama.cpp)",
    endpoint: "http://localhost:8080/v1/chat/completions",
    model: "",
    key_placeholder: "No key needed",
    show_endpoint: true,
  },
}

export const PROVIDER_OPTIONS = Object.entries(PROVIDER_PRESETS).map(
  ([value, preset]) => ({
    value,
    label: preset.label,
  }),
)
