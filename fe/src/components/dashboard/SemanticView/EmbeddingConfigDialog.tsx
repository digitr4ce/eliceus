import { useState } from "react"

import { zodResolver } from "@hookform/resolvers/zod"
import { Loader2 } from "lucide-react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { AIProvider, Collection, UpdateCollectionPayload } from "@/types"

const embeddingSchema = z.object({
  embedding_provider: z.enum(["openai_compatible", "openrouter", "anthropic", "google", "local_llama"]),
  embedding_model: z.string().min(1, "Model is required"),
  embedding_endpoint: z.string().optional(),
  embedding_api_key: z.string().optional(),
})

type EmbeddingFormValues = z.infer<typeof embeddingSchema>

const PROVIDER_DEFAULTS: Record<AIProvider, string> = {
  openai_compatible: "text-embedding-3-small",
  openrouter: "openai/text-embedding-3-small",
  anthropic: "claude-sonnet-4-20250514",
  google: "text-embedding-004",
  local_llama: "nomic-embed-text",
}

interface EmbeddingConfigDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  collection: Collection
  onSave: (payload: UpdateCollectionPayload) => Promise<void>
  isSaving: boolean
}

export function EmbeddingConfigDialog({
  open,
  onOpenChange,
  collection,
  onSave,
  isSaving,
}: EmbeddingConfigDialogProps) {
  const [provider, setProvider] = useState<AIProvider>(
    collection.embedding_provider as AIProvider
  )

  const form = useForm<EmbeddingFormValues>({
    resolver: zodResolver(embeddingSchema),
    defaultValues: {
      embedding_provider: collection.embedding_provider as AIProvider,
      embedding_model: collection.embedding_model || PROVIDER_DEFAULTS[collection.embedding_provider as AIProvider] || "text-embedding-3-small",
      embedding_endpoint: collection.embedding_endpoint || "",
      embedding_api_key: "",
    },
  })

  const handleProviderChange = (value: AIProvider) => {
    setProvider(value)
    form.setValue("embedding_provider", value)
    form.setValue("embedding_model", PROVIDER_DEFAULTS[value] || "")
  }

  const handleSubmit = async (values: EmbeddingFormValues) => {
    try {
      await onSave(values)
      toast.success("Embedding config saved")
      onOpenChange(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save embedding config")
    }
  }

  const showEndpoint = provider === "openai_compatible" || provider === "local_llama"

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Configure Embeddings</DialogTitle>
          <DialogDescription>
            Set up the embedding model provider for generating text embeddings.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(handleSubmit)}>
          <div className="space-y-4">
            <FieldGroup>
              <FieldLabel>Provider</FieldLabel>
              <Select
                value={provider}
                onValueChange={handleProviderChange}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="openai_compatible">OpenAI Compatible</SelectItem>
                  <SelectItem value="openrouter">OpenRouter</SelectItem>
                  <SelectItem value="anthropic">Anthropic</SelectItem>
                  <SelectItem value="google">Google Gemini</SelectItem>
                  <SelectItem value="local_llama">Local Llama</SelectItem>
                </SelectContent>
              </Select>
              <FieldDescription>
                Provider for generating text embeddings
              </FieldDescription>
            </FieldGroup>

            <FieldGroup>
              <FieldLabel>Model</FieldLabel>
              <Input
                {...form.register("embedding_model")}
                placeholder={PROVIDER_DEFAULTS[provider] || "Model name"}
              />
              <FieldDescription>
                Embedding model name (e.g., text-embedding-3-small)
              </FieldDescription>
              <FieldError>{form.formState.errors.embedding_model?.message}</FieldError>
            </FieldGroup>

            {showEndpoint && (
              <FieldGroup>
                <FieldLabel>Endpoint</FieldLabel>
                <Input
                  {...form.register("embedding_endpoint")}
                  placeholder="https://api.openai.com/v1"
                />
                <FieldDescription>
                  API endpoint URL (required for OpenAI-compatible and local)
                </FieldDescription>
                <FieldError>{form.formState.errors.embedding_endpoint?.message}</FieldError>
              </FieldGroup>
            )}

            <FieldGroup>
              <FieldLabel>API Key</FieldLabel>
              <Input
                {...form.register("embedding_api_key")}
                type="password"
                placeholder="sk-..."
              />
              <FieldDescription>
                {collection.embedding_api_key_masked
                  ? `Current: ${collection.embedding_api_key_masked} (leave blank to keep)`
                  : "Leave blank to skip (some local providers don't need a key)"}
              </FieldDescription>
            </FieldGroup>
          </div>

          <DialogFooter className="mt-6">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Config
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
