import { useState } from "react"
import { Plus, X, Tag, Calendar, FileText } from "lucide-react"

import { Button } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"
import { FormField } from "@/components/ui/form-field"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import type { PromptConfig } from "@/hooks/useAIAnnotation"

type PromptConfigPanelProps = {
  promptConfig: PromptConfig
  onUpdate: (updates: Partial<PromptConfig>) => void
  onAddEntityType: (type: string) => void
  onRemoveEntityType: (type: string) => void
  onAddEventType: (type: string) => void
  onRemoveEventType: (type: string) => void
  onInsertToken: (token: string) => void
}

export function PromptConfigPanel({
  promptConfig,
  onUpdate,
  onAddEntityType,
  onRemoveEntityType,
  onAddEventType,
  onRemoveEventType,
  onInsertToken,
}: PromptConfigPanelProps) {
  const [newEntityType, setNewEntityType] = useState("")
  const [newEventType, setNewEventType] = useState("")

  const handleAddEntityType = () => {
    const trimmed = newEntityType.trim()
    if (trimmed) {
      onAddEntityType(trimmed)
      setNewEntityType("")
    }
  }

  const handleAddEventType = () => {
    const trimmed = newEventType.trim()
    if (trimmed) {
      onAddEventType(trimmed)
      setNewEventType("")
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <Label className="flex items-center gap-1.5 text-xs font-medium">
          <Tag className="h-3.5 w-3.5" />
          Insertable Tokens
        </Label>
        <div className="mt-2 flex flex-wrap gap-1.5">
          <TokenBadge
            label="{{entity_types}}"
            onClick={() => onInsertToken("{{entity_types}}")}
          />
          <TokenBadge
            label="{{event_types}}"
            onClick={() => onInsertToken("{{event_types}}")}
          />
          <TokenBadge
            label="{{instructions}}"
            onClick={() => onInsertToken("{{instructions}}")}
          />
          <TokenBadge
            label="{{document}}"
            onClick={() => onInsertToken("{{document}}")}
          />
        </div>
      </div>

      <div>
        <Label className="flex items-center gap-1.5 text-xs font-medium">
          <Tag className="h-3.5 w-3.5" />
          Entity Types
        </Label>
        <div className="mt-2 space-y-1.5">
          {promptConfig.entityTypes.length === 0 && (
            <EmptyState>No entity types defined.</EmptyState>
          )}
          {promptConfig.entityTypes.map((type) => (
            <div
              key={type}
              className="flex items-center justify-between rounded-md border bg-card px-2.5 py-1.5 text-xs"
            >
              <span className="font-medium">{type}</span>
              <Button
                variant="ghost"
                size="icon-xs"
                onClick={() => onRemoveEntityType(type)}
              >
                <X className="h-3 w-3" />
              </Button>
            </div>
          ))}
        </div>
        <div className="mt-2 flex gap-1.5">
          <Input
            value={newEntityType}
            onChange={(e) => setNewEntityType(e.target.value)}
            placeholder="Add entity type..."
            className="h-7 text-xs"
            onKeyDown={(e) => {
              if (e.key === "Enter") handleAddEntityType()
            }}
          />
          <Button size="xs" onClick={handleAddEntityType} disabled={!newEntityType.trim()}>
            <Plus className="h-3 w-3" />
          </Button>
        </div>
      </div>

      <div>
        <Label className="flex items-center gap-1.5 text-xs font-medium">
          <Calendar className="h-3.5 w-3.5" />
          Event Types
        </Label>
        <div className="mt-2 space-y-1.5">
          {promptConfig.eventTypes.length === 0 && (
            <EmptyState>No event types defined.</EmptyState>
          )}
          {promptConfig.eventTypes.map((type) => (
            <div
              key={type}
              className="flex items-center justify-between rounded-md border bg-card px-2.5 py-1.5 text-xs"
            >
              <span className="font-medium">{type}</span>
              <Button
                variant="ghost"
                size="icon-xs"
                onClick={() => onRemoveEventType(type)}
              >
                <X className="h-3 w-3" />
              </Button>
            </div>
          ))}
        </div>
        <div className="mt-2 flex gap-1.5">
          <Input
            value={newEventType}
            onChange={(e) => setNewEventType(e.target.value)}
            placeholder="Add event type..."
            className="h-7 text-xs"
            onKeyDown={(e) => {
              if (e.key === "Enter") handleAddEventType()
            }}
          />
          <Button size="xs" onClick={handleAddEventType} disabled={!newEventType.trim()}>
            <Plus className="h-3 w-3" />
          </Button>
        </div>
      </div>

      <FormField>
        <Label htmlFor="ai-instructions" className="flex items-center gap-1.5">
          <FileText className="h-3.5 w-3.5" />
          Custom Instructions
        </Label>
        <Textarea
          id="ai-instructions"
          value={promptConfig.instructions}
          onChange={(e) => onUpdate({ instructions: e.target.value })}
          placeholder="Additional instructions for the LLM..."
          className="min-h-[80px] text-xs"
        />
      </FormField>
    </div>
  )
}

function TokenBadge({
  label,
  onClick,
}: {
  label: string
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      className="inline-flex items-center rounded-md border border-dashed border-primary/50 bg-primary/5 px-2 py-0.5 text-[10px] font-mono font-medium text-primary transition-colors hover:bg-primary/10 hover:border-primary"
      title="Click to insert into prompt"
    >
      {label}
    </button>
  )
}
