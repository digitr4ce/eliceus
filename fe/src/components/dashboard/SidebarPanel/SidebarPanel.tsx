import { useEffect, useState } from "react"
import { Settings, FileText, Layers, Palette, AlertCircle } from "lucide-react"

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
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import type { Annotation, Collection, Entity, Event, Link, Span, UpdateCollectionPayload } from "@/types"
import { Section } from "./Section"
import { ItemCard } from "./ItemCard"
import { Separator } from "@/components/ui/separator"
import { RelationCard } from "@/components/ui/relation-card"

type SidebarView = "nodes" | "ai-config" | "ux-config" | "prompt-config"

type SidebarPanelProps = {
  spans: Span[]
  entities: Entity[]
  events: Event[]
  links: Link[]
  collection: Collection | null
  selectedPartId: number | null
  annotations: Annotation[]
  onUpdateCollection: (id: number, payload: UpdateCollectionPayload) => void
  onInsertToken: (token: string) => void
  onNavigateToItem: (itemType: "span" | "entity" | "event", itemId: number) => void
  autoSwitchParts: boolean
  onAutoSwitchPartsChange: (value: boolean) => void
  highlightedListItem: { itemType: "span" | "entity" | "event"; itemId: number } | null
  isSaving?: boolean
  onDeleteLink?: (link: Link) => void
  onEditLink?: (link: Link) => void
  onFindEntities?: (eventId: number, partId: number) => void
  findingEntitiesEventId?: number | null
}

export function SidebarPanel({
  spans,
  entities,
  events,
  links,
  collection,
  selectedPartId,
  annotations,
  onUpdateCollection,
  onInsertToken,
  onNavigateToItem,
  autoSwitchParts,
  onAutoSwitchPartsChange,
  highlightedListItem,
  isSaving,
  onDeleteLink,
  onEditLink,
  onFindEntities,
  findingEntitiesEventId,
}: SidebarPanelProps) {
  const [view, setView] = useState<SidebarView>("nodes")
  const [spansOpen, setSpansOpen] = useState(true)
  const [entitiesOpen, setEntitiesOpen] = useState(true)
  const [eventsOpen, setEventsOpen] = useState(true)
  const [relationsOpen, setRelationsOpen] = useState(true)
  const [filterSpansToPart, setFilterSpansToPart] = useState(false)
  const [filterEntitiesToPart, setFilterEntitiesToPart] = useState(false)
  const [filterEventsToPart, setFilterEventsToPart] = useState(false)
  const [filterRelationsToPart, setFilterRelationsToPart] = useState(false)

  const entityPartIds = new Map<number, Set<number>>()
  const eventPartIds = new Map<number, Set<number>>()
  const eventsWithEntity = new Set<number>()
  // TODO: What exactly are we doing here? This looks odd.
  for (const ann of annotations) {
    if (ann.entity?.id) {
      const ids = entityPartIds.get(ann.entity.id) ?? new Set()
      ids.add(ann.document_part_id)
      entityPartIds.set(ann.entity.id, ids)
    }
    if (ann.event?.id) {
      const ids = eventPartIds.get(ann.event.id) ?? new Set()
      ids.add(ann.document_part_id)
      eventPartIds.set(ann.event.id, ids)
    }
    if (ann.event?.id && ann.entity?.id) {
      eventsWithEntity.add(ann.event.id)
    }
  }

  const relationPartIds = new Map<string, Set<number>>()
  for (const link of links) {
    const key = `${link.from_id}-${link.to_id}-${link.relation}`
    const fromIds = link.from_type === "Entity" ? entityPartIds.get(link.from_id) : eventPartIds.get(link.from_id)
    const toIds = link.to_type === "Entity" ? entityPartIds.get(link.to_id) : eventPartIds.get(link.to_id)
    if (fromIds && toIds) {
      const shared = new Set([...fromIds].filter(id => toIds.has(id)))
      if (shared.size > 0) {
        relationPartIds.set(key, shared)
      }
    }
  }

  // TODO: Filtering on FE might not be feasible longterm. Consider BE filtering by default.
  const filteredSpans = filterSpansToPart && selectedPartId !== null
    ? spans.filter((s) => s.document_part_id === selectedPartId)
    : spans

  const filteredEntities = filterEntitiesToPart && selectedPartId !== null
    ? entities.filter((e) => entityPartIds.get(e.id)?.has(selectedPartId))
    : entities

  const filteredEvents = filterEventsToPart && selectedPartId !== null
    ? events.filter((e) => eventPartIds.get(e.id)?.has(selectedPartId))
    : events

  const filteredLinks = filterRelationsToPart && selectedPartId !== null
    ? links.filter((link) => {
        const key = `${link.from_id}-${link.to_id}-${link.relation}`
        return relationPartIds.get(key)?.has(selectedPartId)
      })
    : links

  useEffect(() => {
    if (!highlightedListItem) return
    const el = document.querySelector(`[data-item-id="${highlightedListItem.itemType}-${highlightedListItem.itemId}"]`)
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" })
      el.classList.add("ring-2", "ring-amber-400", "ring-offset-1")
      setTimeout(() => {
        el.classList.remove("ring-2", "ring-amber-400", "ring-offset-1")
      }, 2500)
    }
  }, [highlightedListItem])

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
            <label className="flex items-center gap-1.5 px-1 py-0.5 text-[11px] text-muted-foreground cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoSwitchParts}
                onChange={() => onAutoSwitchPartsChange(!autoSwitchParts)}
                className="rounded"
              />
              always switch to the correct part when navigating
            </label>
            <Section title="Spans" isOpen={spansOpen} onToggle={() => setSpansOpen((o) => !o)}>
              <Separator className="my-2" />
              <div className="space-y-1">
                <label className="flex items-center gap-1.5 px-1 py-0.5 text-[11px] text-muted-foreground cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={filterSpansToPart}
                    onChange={() => setFilterSpansToPart((v) => !v)}
                    className="rounded"
                  />
                  only show in current part
                </label>
              </div>
              <div className="space-y-2">
                {filteredSpans.length === 0 && <EmptyState>No spans{filterSpansToPart ? " in this part" : ""}.</EmptyState>}
                {filteredSpans.map((span) => (
                  <ItemCard
                    key={span.id}
                    id={span.id}
                    label={span.text.slice(0, 80)}
                    offsets={`${span.start_offset}-${span.end_offset}`}
                    onClick={() => onNavigateToItem("span", span.id)}
                    dataItemId={`span-${span.id}`}
                  />
                ))}
              </div>
            </Section>

            <Section title="Entities" isOpen={entitiesOpen} onToggle={() => setEntitiesOpen((o) => !o)}>
              <Separator className="my-2" />
              <div className="space-y-1">
                <label className="flex items-center gap-1.5 px-1 py-0.5 text-[11px] text-muted-foreground cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={filterEntitiesToPart}
                    onChange={() => setFilterEntitiesToPart((v) => !v)}
                    className="rounded"
                  />
                  only show in current part
                </label>
              </div>
              <div className="space-y-2">
                {filteredEntities.length === 0 && <EmptyState>No entities{filterEntitiesToPart ? " in this part" : ""}.</EmptyState>}
                {filteredEntities.map((entity) => (
                  <ItemCard
                    key={entity.id}
                    id={entity.id}
                    label={entity.label || "Unnamed"}
                    subtitle={entity.type || "Unspecified"}
                    onClick={() => onNavigateToItem("entity", entity.id)}
                    dataItemId={`entity-${entity.id}`}
                  />
                ))}
              </div>
            </Section>

            <Section title="Events" isOpen={eventsOpen} onToggle={() => setEventsOpen((o) => !o)}>
              <Separator className="my-2" />
              <div className="space-y-1">
                <label className="flex items-center gap-1.5 px-1 py-0.5 text-[11px] text-muted-foreground cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={filterEventsToPart}
                    onChange={() => setFilterEventsToPart((v) => !v)}
                    className="rounded"
                  />
                  only show in current part
                </label>
              </div>
              <div className="space-y-2">
                {filteredEvents.length === 0 && <EmptyState>No events{filterEventsToPart ? " in this part" : ""}.</EmptyState>}
                {(() => {
                  const missingEntities: Array<{ eventId: number; partId: number }> = []
                  for (const e of filteredEvents) {
                    if (eventsWithEntity.has(e.id)) continue
                    const ann = annotations.find(a => a.event?.id === e.id)
                    if (ann?.document_part_id) {
                      missingEntities.push({ eventId: e.id, partId: ann.document_part_id })
                    }
                  }
                  const firstMissing = missingEntities[0]
                  return (
                    <>
                      {missingEntities.length > 0 && onFindEntities && (
                        <div className="flex items-center justify-between rounded-md border border-amber-300 bg-amber-50/50 px-2 py-1.5 text-[11px]">
                          <span className="text-amber-700">
                            {missingEntities.length} event{missingEntities.length > 1 ? "s" : ""} without entities
                          </span>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-5 text-[10px] px-1.5"
                            disabled={findingEntitiesEventId !== null}
                            onClick={() => onFindEntities(firstMissing.eventId, firstMissing.partId)}
                          >
                            {findingEntitiesEventId !== null ? "..." : "Find entities"}
                          </Button>
                        </div>
                      )}
                      {filteredEvents.map(event => {
                        const hasEntity = eventsWithEntity.has(event.id)
                        return (
                          <div key={event.id} className="flex items-center gap-1">
                            <ItemCard
                              id={event.id}
                              label={event.label || "Unnamed"}
                              subtitle={event.type || "Unspecified"}
                              onClick={() => onNavigateToItem("event", event.id)}
                              dataItemId={`event-${event.id}`}
                            />
                            {!hasEntity && (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <AlertCircle className="h-3.5 w-3.5 text-amber-500 shrink-0 cursor-help" />
                                </TooltipTrigger>
                                <TooltipContent side="left">
                                  This event has no linked entity.
                                </TooltipContent>
                              </Tooltip>
                            )}
                          </div>
                        )
                      })}
                    </>
                  )
                })()}
              </div>
            </Section>

            <Section title="Relations" isOpen={relationsOpen} onToggle={() => setRelationsOpen((o) => !o)}>
              <Separator className="my-2" />
              <div className="space-y-1">
                <label className="flex items-center gap-1.5 px-1 py-0.5 text-[11px] text-muted-foreground cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={filterRelationsToPart}
                    onChange={() => setFilterRelationsToPart((v) => !v)}
                    className="rounded"
                  />
                  only show in current part
                </label>
              </div>
              <div className="space-y-2">
                {filteredLinks.length === 0 && <EmptyState>No relations{filterRelationsToPart ? " in this part" : ""}.</EmptyState>}
                {filteredLinks.map((link, i) => (
                  <RelationCard
                    key={`${link.from_id}-${link.to_id}-${link.relation}-${i}`}
                    link={link}
                    relationTypeColors={collection?.relation_type_colors ?? null}
                    onEditLink={onEditLink}
                    onDeleteLink={onDeleteLink}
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
            <UXConfigPanel key={collection.id} collection={collection} entities={entities} events={events} links={links} onUpdate={onUpdateCollection} isSaving={isSaving} />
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
