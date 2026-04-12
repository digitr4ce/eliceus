import { useState } from "react"
import { Key, Globe, Cpu, HardDrive } from "lucide-react"

import { FormField } from "@/components/ui/form-field"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { AIConfigRead, AIConfigUpdate, AIProvider, ModelRegistryEntry } from "@/types"
import { TEXT_XS_MUTED } from "@/lib/constants"

type AIConfigPanelProps = {
  config: AIConfigRead | null
  onUpdate: (updates: AIConfigUpdate) => void
  registeredModels: ModelRegistryEntry[]
}

const PROVIDER_OPTIONS: { value: AIProvider; label: string; desc: string }[] = [
  { value: "auto", label: "Auto-detect", desc: "Detect from endpoint/model" },
  { value: "openai_api", label: "OpenAI-compatible", desc: "Any OpenAI-like API" },
  { value: "local", label: "Local (.gguf)", desc: "llama-cpp-python model" },
]

export function AIConfigPanel({ config, onUpdate, registeredModels }: AIConfigPanelProps) {
  const [apiKey, setApiKey] = useState("")
  const [endpoint, setEndpoint] = useState(config?.api_endpoint ?? "")
  const [model, setModel] = useState(config?.model ?? "gpt-4o")
  const [provider, setProvider] = useState<AIProvider>(config?.provider ?? "auto")

  const isLocal = provider === "local"
  const showApiKey = !isLocal

  const handleProviderChange = (value: AIProvider) => {
    setProvider(value)
    onUpdate({ provider: value })
  }

  const handleEndpointBlur = () => {
    if (endpoint !== (config?.api_endpoint ?? "")) {
      onUpdate({ api_endpoint: endpoint })
    }
  }

  const handleModelBlur = () => {
    if (model !== (config?.model ?? "")) {
      onUpdate({ model })
    }
  }

  const handleApiKeyBlur = () => {
    if (apiKey) {
      onUpdate({ api_key: apiKey })
      setApiKey("")
    }
  }

  const handleModelSelect = (modelName: string) => {
    setModel(modelName)
    onUpdate({ model: modelName })
  }

  return (
    <div className="space-y-3">
      {/* Provider selector */}
      <FormField>
        <Label htmlFor="ai-provider" className="flex items-center gap-1.5">
          <HardDrive className="h-3.5 w-3.5" />
          Provider
        </Label>
        <Select value={provider} onValueChange={handleProviderChange}>
          <SelectTrigger id="ai-provider" className="text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PROVIDER_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value} className="text-xs">
                {opt.label}
                <span className="ml-2 text-muted-foreground">({opt.desc})</span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FormField>

      {/* Endpoint (hidden for local) */}
      {!isLocal && (
        <FormField>
          <Label htmlFor="ai-endpoint" className="flex items-center gap-1.5">
            <Globe className="h-3.5 w-3.5" />
            API Endpoint
          </Label>
          <Input
            id="ai-endpoint"
            value={endpoint}
            onChange={(e) => setEndpoint(e.target.value)}
            onBlur={handleEndpointBlur}
            placeholder="https://api.openai.com/v1"
            className="text-xs"
          />
        </FormField>
      )}

      {/* API Key (hidden for local) */}
      {showApiKey && (
        <FormField>
          <Label htmlFor="ai-key" className="flex items-center gap-1.5">
            <Key className="h-3.5 w-3.5" />
            API Key
          </Label>
          <Input
            id="ai-key"
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            onBlur={handleApiKeyBlur}
            placeholder={config?.has_api_key ? "Key configured (enter new to update)" : "sk-..."}
            className="text-xs"
          />
        </FormField>
      )}

      {/* Model selection */}
      <FormField>
        <Label htmlFor="ai-model" className="flex items-center gap-1.5">
          <Cpu className="h-3.5 w-3.5" />
          Model
        </Label>

        {isLocal && registeredModels.length > 0 ? (
          <div className="space-y-2">
            <Select value={model} onValueChange={handleModelSelect}>
              <SelectTrigger id="ai-model" className="text-xs">
                <SelectValue placeholder="Select a model..." />
              </SelectTrigger>
              <SelectContent>
                {registeredModels
                  .filter((m) => m.file_exists)
                  .map((m) => (
                    <SelectItem key={m.name} value={m.name} className="text-xs">
                      {m.name}
                      {m.is_loaded && " (loaded)"}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
            <p className={TEXT_XS_MUTED}>Or enter a direct .gguf path:</p>
            <Input
              value={model}
              onChange={(e) => setModel(e.target.value)}
              onBlur={handleModelBlur}
              placeholder="/models/custom-model.gguf"
              className="text-xs"
            />
          </div>
        ) : (
          <Input
            id="ai-model"
            value={model}
            onChange={(e) => setModel(e.target.value)}
            onBlur={handleModelBlur}
            placeholder={isLocal ? "/models/model.gguf or registered name" : "gpt-4o"}
            className="text-xs"
          />
        )}
      </FormField>

      <p className={TEXT_XS_MUTED}>
        {isLocal
          ? "Local models require llama-cpp-python. Register models in the Models tab."
          : "Configuration is stored securely on the server. API keys are encrypted."}
      </p>
    </div>
  )
}
