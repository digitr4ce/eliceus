import { useState } from "react"
import { Settings, FileText, HardDrive, Network } from "lucide-react"

import { AIConfigPanel } from "@/components/dashboard/AIConfigPanel/AIConfigPanel"
import { ModelRegistryPanel } from "@/components/dashboard/ModelRegistryPanel/ModelRegistryPanel"
import { PromptConfigPanel } from "@/components/dashboard/PromptConfigPanel/PromptConfigPanel"
import { EmptyState } from "@/components/ui/empty-state"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { Entity, Event, Span, AIConfigRead, AIConfigUpdate, PromptConfig, ModelRegistryEntry } from "@/types"
import { Section } from "./Section"
import { ItemCard } from "./ItemCard"
import { Separator } from "@/components/ui/separator"

type SidebarSection = "nodes" | "ai-config" | "models" | "prompt-config"
type SidebarPanelProps = {
  spans: Span[]
  entities: Entity[]
  events: Event[]
  config: AIConfigRead | null
  onUpdateConfig: (updates: AIConfigUpdate) => void
  promptConfig: PromptConfig
  onUpdatePromptConfig: (updates: AIConfigUpdate) => void
  onAddEntityType: (type: string) => void
  onRemoveEntityType: (type: string) => void
  onAddEventType: (type: string) => void
  onRemoveEventType: (type: string) => void
  onInsertToken: (token: string) => void
  registeredModels: ModelRegistryEntry[]
  onRegisterModel: (name: string, path: string) => void
  onUnregisterModel: (name: string) => void
  onLoadModel: (name: string) => void
  onUnloadModel: (name: string) => void
}

const SIDEBAR_SECTIONS: { value: SidebarSection; label: string; icon: React.ElementType }[] = [
  { value: "nodes", label: "Nodes & Edges", icon: Network },
  { value: "ai-config", label: "AI Config", icon: Settings },
  { value: "models", label: "Models", icon: HardDrive },
  { value: "prompt-config", label: "Prompts", icon: FileText },
]

export function SidebarPanel({
  spans,
  entities,
  events,
  config,
  onUpdateConfig,
  promptConfig,
  onUpdatePromptConfig,
  onAddEntityType,
  onRemoveEntityType,
  onAddEventType,
  onRemoveEventType,
  onInsertToken,
  registeredModels,
  onRegisterModel,
  onUnregisterModel,
  onLoadModel,
  onUnloadModel,
}: SidebarPanelProps) {
  const [spansOpen, setSpansOpen] = useState(true)
  const [entitiesOpen, setEntitiesOpen] = useState(true)
  const [eventsOpen, setEventsOpen] = useState(true)
  const [section, setSection] = useState<SidebarSection>("nodes")

  return (
    <div className="flex h-full w-full flex-col">
      <Select value={section} onValueChange={(v: SidebarSection) => setSection(v)}>
        <SelectTrigger className="mx-3 mt-2 border-none bg-transparent px-2 py-1 text-xs font-medium shadow-none hover:bg-muted focus:ring-0 [&>svg]:size-3">
          <span className="flex items-center gap-1.5">
            <SelectValue />
          </span>
        </SelectTrigger>
        <SelectContent>
          {SIDEBAR_SECTIONS.map((s) => {
            const SIcon = s.icon
            return (
              <SelectItem key={s.value} value={s.value} className="text-xs">
                <span className="flex items-center gap-2">
                  <SIcon className="h-3 w-3" />
                  {s.label}
                </span>
              </SelectItem>
            )
          })}
        </SelectContent>
      </Select>

      {section === "nodes" && (
        <div className="mt-2 flex min-h-0 flex-1 flex-col overflow-hidden">
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto space-y-1 pr-0.5">
            <Section title="Spans" isOpen={spansOpen} onToggle={() => setSpansOpen((o) => !o)}>
              <Separator className="my-2" />
              <div className="space-y-2">
                {spans.length === 0 && (
                  <EmptyState>No spans yet.</EmptyState>
                )}
                {spans.map((span) => (
                  <ItemCard
                    key={span.id}
                    id={span.id}
                    label={span.text.slice(0, 80)}
                    offsets={`${span.start_offset}-${span.end_offset}`}
                  />
                ))}
              </div>
            </Section>

            <Section title="Entities" isOpen={entitiesOpen} onToggle={() => setEntitiesOpen((o) => !o)}>
              <Separator className="my-2" />
              <div className="space-y-2">
                {entities.length === 0 && (
                  <EmptyState>No entities yet.</EmptyState>
                )}
                {entities.map((entity) => (
                  <ItemCard
                    key={entity.id}
                    id={entity.id}
                    label={entity.label || "Unnamed"}
                    subtitle={entity.type || "Unspecified"}
                  />
                ))}
              </div>
            </Section>

            <Section title="Events" isOpen={eventsOpen} onToggle={() => setEventsOpen((o) => !o)}>
              <Separator className="my-2" />
              <div className="space-y-2">
                {events.length === 0 && (
                  <EmptyState>No events yet.</EmptyState>
                )}
                {events.map((event) => (
                  <ItemCard
                    key={event.id}
                    id={event.id}
                    label={event.label || "Unnamed"}
                    subtitle={event.type || "Unspecified"}
                  />
                ))}
              </div>
            </Section>
          </div>
        </div>
      )}

      {section === "ai-config" && (
        <div className="mt-2">
          <AIConfigPanel
            config={config}
            onUpdate={onUpdateConfig}
            registeredModels={registeredModels}
          />
        </div>
      )}

      {section === "models" && (
        <div className="mt-2">
          <ModelRegistryPanel
            models={registeredModels}
            onRegister={onRegisterModel}
            onUnregister={onUnregisterModel}
            onLoad={onLoadModel}
            onUnload={onUnloadModel}
          />
        </div>
      )}

      {section === "prompt-config" && (
        <div className="mt-2">
          <PromptConfigPanel
            promptConfig={promptConfig}
            onUpdate={onUpdatePromptConfig}
            onAddEntityType={onAddEntityType}
            onRemoveEntityType={onRemoveEntityType}
            onAddEventType={onAddEventType}
            onRemoveEventType={onRemoveEventType}
            onInsertToken={onInsertToken}
          />
        </div>
      )}
    </div>
  )
}