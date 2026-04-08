import { Key, Globe, Cpu } from "lucide-react"

import { FormField } from "@/components/ui/form-field"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { AIConfig } from "@/types"
import { TEXT_XS_MUTED } from "@/lib/constants"

type AIConfigPanelProps = {
  config: AIConfig
  onUpdate: (updates: Partial<AIConfig>) => void
}

export function AIConfigPanel({ config, onUpdate }: AIConfigPanelProps) {
  return (
    <div className="space-y-3">
      <FormField>
        <Label htmlFor="ai-endpoint" className="flex items-center gap-1.5">
          <Globe className="h-3.5 w-3.5" />
          API Endpoint
        </Label>
        <Input
          id="ai-endpoint"
          value={config.endpoint}
          onChange={(e) => onUpdate({ endpoint: e.target.value })}
          placeholder="https://api.openai.com/v1/chat/completions"
          className="text-xs"
        />
      </FormField>

      <FormField>
        <Label htmlFor="ai-key" className="flex items-center gap-1.5">
          <Key className="h-3.5 w-3.5" />
          API Key
        </Label>
        <Input
          id="ai-key"
          type="password"
          value={config.apiKey}
          onChange={(e) => onUpdate({ apiKey: e.target.value })}
          placeholder="sk-..."
          className="text-xs"
        />
      </FormField>

      <FormField>
        <Label htmlFor="ai-model" className="flex items-center gap-1.5">
          <Cpu className="h-3.5 w-3.5" />
          Model
        </Label>
        <Input
          id="ai-model"
          value={config.model}
          onChange={(e) => onUpdate({ model: e.target.value })}
          placeholder="gpt-4o"
          className="text-xs"
        />
      </FormField>

      <p className={TEXT_XS_MUTED}>
        Configuration is saved locally in your browser.
      </p>
    </div>
  )
}