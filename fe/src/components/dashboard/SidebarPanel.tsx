import { ChevronDown, Settings, FileText } from "lucide-react"

import { AIConfigPanel } from "@/components/dashboard/AIConfigPanel"
import { PromptConfigPanel } from "@/components/dashboard/PromptConfigPanel"
import { Button } from "@/components/ui/button"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { EmptyState } from "@/components/ui/empty-state"
import { Separator } from "@/components/ui/separator"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { Entity, Event, Span } from "@/types"
import type { AIConfig, PromptConfig } from "@/hooks/useAIAnnotation"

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

function Section({
  title,
  children,
  defaultOpen = true,
}: {
  title: string
  children: React.ReactNode
  defaultOpen?: boolean
}) {
  return (
    <Collapsible defaultOpen={defaultOpen}>
      <CollapsibleTrigger asChild>
        <Button variant="ghost" size="sm" className="w-full justify-between">
          {title}
          <ChevronDown className="h-4 w-4 transition-transform data-[state=open]:rotate-180" />
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent>{children}</CollapsibleContent>
    </Collapsible>
  )
}

function ItemCard({
  id,
  label,
  subtitle,
  offsets,
}: {
  id: number
  label: string
  subtitle?: string
  offsets?: string
}) {
  return (
    <div className="rounded-md border bg-card p-2.5 text-xs shadow-sm">
      <div className="font-medium">
        #{id} {label}
        {offsets && (
          <span className="ml-1 text-muted-foreground">[{offsets}]</span>
        )}
      </div>
      {subtitle && (
        <div className="mt-1 text-muted-foreground">{subtitle}</div>
      )}
    </div>
  )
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
  return (
    <Tabs defaultValue="nodes" className="w-full">
      <TabsList className="w-full grid grid-cols-3 h-auto py-1 bg-transparent">
        <TabsTrigger
          value="nodes"
          className="text-[10px] px-1.5 py-1 data-[state=active]:bg-muted rounded-md"
        >
          Nodes & Edges
        </TabsTrigger>
        <TabsTrigger
          value="ai-config"
          className="text-[10px] px-1.5 py-1 data-[state=active]:bg-muted rounded-md"
        >
          <Settings className="h-3 w-3 mr-1" />
          AI Config
        </TabsTrigger>
        <TabsTrigger
          value="prompt-config"
          className="text-[10px] px-1.5 py-1 data-[state=active]:bg-muted rounded-md"
        >
          <FileText className="h-3 w-3 mr-1" />
          Prompts
        </TabsTrigger>
      </TabsList>

      <TabsContent value="nodes" className="mt-2">
        <div className="space-y-1">
          <Section title="Spans">
            <Separator className="my-2" />
            <div className="space-y-2">
              {spans.length === 0 && (
                <EmptyState>No spans yet.</EmptyState>
              )}
              {spans.slice(0, 20).map((span) => (
                <ItemCard
                  key={span.id}
                  id={span.id}
                  label={span.text.slice(0, 80)}
                  offsets={`${span.start_offset}-${span.end_offset}`}
                />
              ))}
            </div>
          </Section>

          <Section title="Entities">
            <Separator className="my-2" />
            <div className="space-y-2">
              {entities.length === 0 && (
                <EmptyState>No entities yet.</EmptyState>
              )}
              {entities.slice(0, 20).map((entity) => (
                <ItemCard
                  key={entity.id}
                  id={entity.id}
                  label={entity.label || "Unnamed"}
                  subtitle={entity.type || "Unspecified"}
                />
              ))}
            </div>
          </Section>

          <Section title="Events">
            <Separator className="my-2" />
            <div className="space-y-2">
              {events.length === 0 && (
                <EmptyState>No events yet.</EmptyState>
              )}
              {events.slice(0, 20).map((event) => (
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
