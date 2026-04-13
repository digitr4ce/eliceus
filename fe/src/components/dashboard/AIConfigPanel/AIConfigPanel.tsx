import { useEffect } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm, Controller } from "react-hook-form"
import { z } from "zod"
import { Key, Globe, Cpu, Save } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Field,
  FieldGroup,
  FieldLabel,
  FieldDescription,
  FieldError,
} from "@/components/ui/field"
import type { AIProvider, Collection, UpdateCollectionPayload } from "@/types"
import { PROVIDER_PRESETS } from "./constants"

const aiConfigSchema = z.object({
  provider: z.string().min(1, "Provider is required"),
  endpoint: z.string(),
  model: z.string().min(1, "Model is required"),
  api_key: z.string().optional(),
})

type AIConfigFormValues = z.infer<typeof aiConfigSchema>

type AIConfigPanelProps = {
  collection: Collection
  onUpdate: (id: number, payload: UpdateCollectionPayload) => void
  isSaving?: boolean
}

export function AIConfigPanel({ collection, onUpdate, isSaving }: AIConfigPanelProps) {
  const form = useForm<AIConfigFormValues>({
    resolver: zodResolver(aiConfigSchema),
    defaultValues: {
      provider: collection.provider,
      endpoint: collection.endpoint,
      model: collection.model,
      api_key: "",
    },
  })

  const { control, handleSubmit, reset, watch, setValue } = form
  const provider = watch("provider")
  const preset = PROVIDER_PRESETS[provider] ?? PROVIDER_PRESETS.openai_compatible

  useEffect(() => {
    reset({
      provider: collection.provider,
      endpoint: collection.endpoint,
      model: collection.model,
      api_key: "",
    })
  }, [collection.provider, collection.endpoint, collection.model, reset])

  const handleProviderChange = (value: string) => {
    const p = PROVIDER_PRESETS[value]
    if (!p) return
    setValue("provider", value as AIProvider, { shouldDirty: true })
    setValue("endpoint", p.endpoint, { shouldDirty: true })
    setValue("model", p.model, { shouldDirty: true })
  }

  const onSubmit = (data: AIConfigFormValues) => {
    const payload: UpdateCollectionPayload = {
      provider: data.provider as AIProvider,
      endpoint: data.endpoint,
      model: data.model,
    }
    if (data.api_key) {
      payload.api_key = data.api_key
    }
    onUpdate(collection.id, payload)
    reset({ ...data, api_key: "" })
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <FieldGroup>
        <Controller
          name="provider"
          control={control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="ai-provider" className="flex items-center gap-1.5">
                <Cpu className="h-3.5 w-3.5" />
                Provider
              </FieldLabel>
              <Select value={field.value} onValueChange={handleProviderChange}>
                <SelectTrigger className="w-full text-xs">
                  <SelectValue placeholder="Select provider" />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(PROVIDER_PRESETS).map(([value, p]) => (
                    <SelectItem key={value} value={value}>
                      {p.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {fieldState.invalid && <FieldError>{fieldState.error?.message}</FieldError>}
            </Field>
          )}
        />

        {preset.show_endpoint && (
          <Controller
            name="endpoint"
            control={control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="ai-endpoint" className="flex items-center gap-1.5">
                  <Globe className="h-3.5 w-3.5" />
                  API Endpoint
                </FieldLabel>
                <Input
                  id="ai-endpoint"
                  {...field}
                  placeholder={preset.endpoint}
                  className="text-xs"
                />
                {fieldState.invalid && <FieldError>{fieldState.error?.message}</FieldError>}
              </Field>
            )}
          />
        )}

        <Controller
          name="api_key"
          control={control}
          render={({ field }) => (
            <Field>
              <FieldLabel htmlFor="ai-key" className="flex items-center gap-1.5">
                <Key className="h-3.5 w-3.5" />
                API Key
              </FieldLabel>
              <Input
                id="ai-key"
                type="password"
                {...field}
                placeholder={preset.key_placeholder}
                className="text-xs"
              />
              {collection.api_key_masked && (
                <FieldDescription>Current: {collection.api_key_masked}</FieldDescription>
              )}
            </Field>
          )}
        />

        <Controller
          name="model"
          control={control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="ai-model" className="flex items-center gap-1.5">
                <Cpu className="h-3.5 w-3.5" />
                Model
              </FieldLabel>
              <Input
                id="ai-model"
                {...field}
                placeholder={preset.model}
                className="text-xs"
              />
              {fieldState.invalid && <FieldError>{fieldState.error?.message}</FieldError>}
            </Field>
          )}
        />

        <FieldDescription>API keys are encrypted and stored on the server.</FieldDescription>

        <Button type="submit" size="sm" className="w-full" disabled={isSaving}>
          <Save className="h-3.5 w-3.5 mr-1.5" />
          {isSaving ? "Saving..." : "Save AI Config"}
        </Button>
      </FieldGroup>
    </form>
  )
}
