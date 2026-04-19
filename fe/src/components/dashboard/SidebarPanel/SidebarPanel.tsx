import { useState } from "react"
import { Settings, FileText, Layers, Palette } from "lucide-react"

import { AIConfigPanel } from "@/components/dashboard/AIConfigPanel/AIConfigPanel"
import { UXConfigPanel } from "@/components/dashboard/UXConfigPanel/UXConfigPanel"
import { PromptConfigPanel } from "@/components/dashboard/PromptConfigPanel/PromptConfigPanel"
import { EmptyState } from "@/components/ui/empty-state"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { Collection, Entity, Event, Span, UpdateCollectionPayload } from "@/types"
import { Section } from "./Section"
import { ItemCard } from "./ItemCard"
import { Separator } from "@/components/ui/separator"

type SidebarView = "nodes" | "ai-config" | "ux-config" | "prompt-config"

type SidebarPanelProps = {
  spans: Span[]
  entities: Entity[]
  events: Event[]
  collection: Collection | null
  onUpdateCollection: (id: number, payload: UpdateCollectionPayload) => void
  onInsertToken: (token: string) => void
  isSaving?: boolean
}

export function SidebarPanel({
  spans,
  entities,
  events,
  collection,
  onUpdateCollection,
  onInsertToken,
  isSaving,
}: SidebarPanelProps) {
  const [view, setView] = useState<SidebarView>("nodes")
  const [spansOpen, setSpansOpen] = useState(true)
  const [entitiesOpen, setEntitiesOpen] = useState(true)
  const [eventsOpen, setEventsOpen] = useState(true)

  return (
    <div className="flex h-full w-full flex-col">
      <div className="shrink-0 pb-2">
        <Select value={view} onValueChange={(v) => setView(v as SidebarView)}>
          <SelectTrigger className="w-full text-xs h-7">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {/* TODO: Use a map to simplify this */}
            <SelectItem value="nodes">
              <span className="flex items-center gap-1.5">
                <Layers className="h-3 w-3" />
                Nodes & Edges
              </span>
            </SelectItem>
            <SelectItem value="ai-config">
              <span className="flex items-center gap-1.5">
                <Settings className="h-3 w-3" />
                AI Config
              </span>
            </SelectItem>
            <SelectItem value="ux-config">
              <span className="flex items-center gap-1.5">
                <Palette className="h-3 w-3" />
                UX Config
              </span>
            </SelectItem>
            <SelectItem value="prompt-config">
              <span className="flex items-center gap-1.5">
                <FileText className="h-3 w-3" />
                Prompts
              </span>
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        {view === "nodes" && (
          <div className="space-y-1">
            <Section title="Spans" isOpen={spansOpen} onToggle={() => setSpansOpen((o) => !o)}>
              <Separator className="my-2" />
              <div className="space-y-2">
                {spans.length === 0 && <EmptyState>No spans yet.</EmptyState>}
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
                {entities.length === 0 && <EmptyState>No entities yet.</EmptyState>}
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
                {events.length === 0 && <EmptyState>No events yet.</EmptyState>}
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
        )}

        {view === "ai-config" && (
          collection ? (
            <AIConfigPanel collection={collection} onUpdate={onUpdateCollection} isSaving={isSaving} />
          ) : (
            <EmptyState>Select a collection to configure AI.</EmptyState>
          )
        )}

        {view === "ux-config" && (
          collection ? (
            <UXConfigPanel key={collection.id} collection={collection} entities={entities} events={events} onUpdate={onUpdateCollection} isSaving={isSaving} />
          ) : (
            <EmptyState>Select a collection to configure UX.</EmptyState>
          )
        )}

        {view === "prompt-config" && (
          collection ? (
            <PromptConfigPanel
              collection={collection}
              onUpdate={onUpdateCollection}
              onInsertToken={onInsertToken}
              isSaving={isSaving}
            />
          ) : (
            <EmptyState>Select a collection to configure prompts.</EmptyState>
          )
        )}
      </div>
    </div>
  )
}
