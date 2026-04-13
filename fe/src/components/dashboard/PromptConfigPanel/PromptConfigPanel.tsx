import { useEffect, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm, Controller } from "react-hook-form"
import { z } from "zod"
import { Plus, X, Tag, Calendar, FileText, Save } from "lucide-react"

import { Button } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  Field,
  FieldGroup,
  FieldLabel,
  FieldError,
} from "@/components/ui/field"
import type { Collection, UpdateCollectionPayload } from "@/types"
import { TokenBadge } from "./TokenBadge"

const promptConfigSchema = z.object({
  entity_types: z.array(z.string()).min(0),
  event_types: z.array(z.string()).min(0),
  instructions: z.string(),
  prompt_template: z.string().optional(),
})

type PromptConfigFormValues = z.infer<typeof promptConfigSchema>

type PromptConfigPanelProps = {
  collection: Collection
  onUpdate: (id: number, payload: UpdateCollectionPayload) => void
  onInsertToken: (token: string) => void
  isSaving?: boolean
}

export function PromptConfigPanel({
  collection,
  onUpdate,
  onInsertToken,
  isSaving,
}: PromptConfigPanelProps) {
  const form = useForm<PromptConfigFormValues>({
    resolver: zodResolver(promptConfigSchema),
    defaultValues: {
      entity_types: collection.entity_types,
      event_types: collection.event_types,
      instructions: collection.instructions,
      prompt_template: collection.prompt_template,
    },
  })

  const { control, handleSubmit, reset, watch, setValue } = form

  const [newEntityType, setNewEntityType] = useState("")
  const [newEventType, setNewEventType] = useState("")

  useEffect(() => {
    reset({
      entity_types: collection.entity_types,
      event_types: collection.event_types,
      instructions: collection.instructions,
      prompt_template: collection.prompt_template,
    })
  }, [collection.entity_types, collection.event_types, collection.instructions, collection.prompt_template, reset])

  // TODO: Incompatible library. And why do we need watch anyways?
  const entityTypes = watch("entity_types")
  const eventTypes = watch("event_types")

  const handleAddEntityType = () => {
    const trimmed = newEntityType.trim()
    if (trimmed && !entityTypes.includes(trimmed)) {
      setValue("entity_types", [...entityTypes, trimmed], { shouldDirty: true })
      setNewEntityType("")
    }
  }

  const handleRemoveEntityType = (type: string) => {
    setValue("entity_types", entityTypes.filter((t) => t !== type), { shouldDirty: true })
  }

  const handleAddEventType = () => {
    const trimmed = newEventType.trim()
    if (trimmed && !eventTypes.includes(trimmed)) {
      setValue("event_types", [...eventTypes, trimmed], { shouldDirty: true })
      setNewEventType("")
    }
  }

  const handleRemoveEventType = (type: string) => {
    setValue("event_types", eventTypes.filter((t) => t !== type), { shouldDirty: true })
  }

  const onSubmit = (data: PromptConfigFormValues) => {
    const payload: UpdateCollectionPayload = {
      entity_types: data.entity_types,
      event_types: data.event_types,
      instructions: data.instructions,
      prompt_template: data.prompt_template,
    }
    onUpdate(collection.id, payload)
    reset(data)
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <FieldGroup>
        <div>
          <FieldLabel className="flex items-center gap-1.5 text-xs font-medium">
            <Tag className="h-3.5 w-3.5" />
            Insertable Tokens
          </FieldLabel>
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

        <Controller
          name="entity_types"
          control={control}
          render={() => (
            <div>
              <FieldLabel className="flex items-center gap-1.5 text-xs font-medium">
                <Tag className="h-3.5 w-3.5" />
                Entity Types
              </FieldLabel>
              <div className="mt-2 space-y-1.5">
                {entityTypes.length === 0 && (
                  <EmptyState>No entity types defined.</EmptyState>
                )}
                {entityTypes.map((type: string) => (
                  <div
                    key={type}
                    className="flex items-center justify-between rounded-md border bg-card px-2.5 py-1.5 text-xs"
                  >
                    <span className="font-medium">{type}</span>
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      type="button"
                      onClick={() => handleRemoveEntityType(type)}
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
                    if (e.key === "Enter") {
                      e.preventDefault()
                      handleAddEntityType()
                    }
                  }}
                />
                <Button size="xs" type="button" onClick={handleAddEntityType} disabled={!newEntityType.trim()}>
                  <Plus className="h-3 w-3" />
                </Button>
              </div>
            </div>
          )}
        />

        <Controller
          name="event_types"
          control={control}
          render={() => (
            <div>
              <FieldLabel className="flex items-center gap-1.5 text-xs font-medium">
                <Calendar className="h-3.5 w-3.5" />
                Event Types
              </FieldLabel>
              <div className="mt-2 space-y-1.5">
                {eventTypes.length === 0 && (
                  <EmptyState>No event types defined.</EmptyState>
                )}
                {eventTypes.map((type: string) => (
                  <div
                    key={type}
                    className="flex items-center justify-between rounded-md border bg-card px-2.5 py-1.5 text-xs"
                  >
                    <span className="font-medium">{type}</span>
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      type="button"
                      onClick={() => handleRemoveEventType(type)}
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
                    if (e.key === "Enter") {
                      e.preventDefault()
                      handleAddEventType()
                    }
                  }}
                />
                <Button size="xs" type="button" onClick={handleAddEventType} disabled={!newEventType.trim()}>
                  <Plus className="h-3 w-3" />
                </Button>
              </div>
            </div>
          )}
        />

        <Controller
          name="instructions"
          control={control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="ai-instructions" className="flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5" />
                Custom Instructions
              </FieldLabel>
              <Textarea
                id="ai-instructions"
                {...field}
                placeholder="Additional instructions for the LLM..."
                className="min-h-[80px] text-xs"
              />
              {fieldState.invalid && <FieldError>{fieldState.error?.message}</FieldError>}
            </Field>
          )}
        />

        <Button type="submit" size="sm" className="w-full" disabled={isSaving}>
          <Save className="h-3.5 w-3.5 mr-1.5" />
          {isSaving ? "Saving..." : "Save Prompt Config"}
        </Button>
      </FieldGroup>
    </form>
  )
}
