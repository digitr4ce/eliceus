import { useState } from "react"
import { Settings, FileText } from "lucide-react"

import { AIConfigPanel } from "@/components/dashboard/AIConfigPanel/AIConfigPanel"
import { PromptConfigPanel } from "@/components/dashboard/PromptConfigPanel/PromptConfigPanel"
import { EmptyState } from "@/components/ui/empty-state"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { Entity, Event, Span, AIConfig, PromptConfig } from "@/types"
import { SIDEBAR_TAB_TRIGGER_CLASS } from "./constants"
import { Section } from "./Section"
import { ItemCard } from "./ItemCard"
import { Separator } from "@/components/ui/separator"

type SidebarPanelProps = {
  spans: Span[]
  entities: Entity[]
  events: Event[]
  config: AIConfig
  onUpdateConfig: (updates: Partial<AIConfig>) => void
  promptConfig: PromptConfig
  onUpdatePromptConfig: (updates: Partial<PromptConfig>) => void
  onAddEntityType: (type: string) => void
  onRemoveEntityType: (type: string) => void
  onAddEventType: (type: string) => void
  onRemoveEventType: (type: string) => void
  onInsertToken: (token: string) => void
}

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
}: SidebarPanelProps) {
  const [spansOpen, setSpansOpen] = useState(true)
  const [entitiesOpen, setEntitiesOpen] = useState(true)
  const [eventsOpen, setEventsOpen] = useState(true)

  return (
    <Tabs defaultValue="nodes" className="flex h-full w-full flex-col">
      <TabsList className="w-full shrink-0 grid grid-cols-3 h-auto py-1 bg-transparent">
        <TabsTrigger value="nodes" className={SIDEBAR_TAB_TRIGGER_CLASS}>
          Nodes & Edges
        </TabsTrigger>
        <TabsTrigger value="ai-config" className={SIDEBAR_TAB_TRIGGER_CLASS}>
          <Settings className="h-3 w-3 mr-1" />
          AI Config
        </TabsTrigger>
        <TabsTrigger value="prompt-config" className={SIDEBAR_TAB_TRIGGER_CLASS}>
          <FileText className="h-3 w-3 mr-1" />
          Prompts
        </TabsTrigger>
      </TabsList>

      <TabsContent value="nodes" className="mt-2 flex min-h-0 flex-1 flex-col overflow-hidden">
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
      </TabsContent>

      <TabsContent value="ai-config" className="mt-2">
        <AIConfigPanel config={config} onUpdate={onUpdateConfig} />
      </TabsContent>

      <TabsContent value="prompt-config" className="mt-2">
        <PromptConfigPanel
          promptConfig={promptConfig}
          onUpdate={onUpdatePromptConfig}
          onAddEntityType={onAddEntityType}
          onRemoveEntityType={onRemoveEntityType}
          onAddEventType={onAddEventType}
          onRemoveEventType={onRemoveEventType}
          onInsertToken={onInsertToken}
        />
      </TabsContent>
    </Tabs>
  )
}