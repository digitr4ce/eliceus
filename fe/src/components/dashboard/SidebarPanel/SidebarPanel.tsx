import { useEffect, useState } from "react"
import { Settings, FileText, Layers, Palette, AlertCircle, Plus, X, Loader2 } from "lucide-react"

import { useUpdateEventMutation } from "@/api/knowledge"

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
  onFindEntitiesBatch?: (eventIds: Array<{ eventId: number; partId: number }>) => void
  findingEntitiesEventId?: number | null
  followUpDebug?: { results: Array<{ eventLabel: string; entities_found: number; entities: Array<{ label: string; type: string; role?: string; is_new?: boolean }> }> } | null
  onClearFollowUpDebug?: () => void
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
   onFindEntitiesBatch,
   findingEntitiesEventId,
   followUpDebug,
   onClearFollowUpDebug,
 }: SidebarPanelProps) {
  const [view, setView] = useState<SidebarView>("nodes")
  const [spansOpen, setSpansOpen] = useState(true)
  const [entitiesOpen, setEntitiesOpen] = useState(true)
  const [eventsOpen, setEventsOpen] = useState(true)
  const [relationsOpen, setRelationsOpen] = useState(true)
  const [filterSpansToPart, setFilterSpansToPart] = useState(true)
  const [filterEntitiesToPart, setFilterEntitiesToPart] = useState(true)
  const [filterEventsToPart, setFilterEventsToPart] = useState(true)
  const [filterRelationsToPart, setFilterRelationsToPart] = useState(true)
  const [managingEventId, setManagingEventId] = useState<number | null>(null)
  const updateEventMutation = useUpdateEventMutation()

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
  for (const link of links) {
    if (link.relation === "INVOLVES" && link.from_type === "Event") {
      eventsWithEntity.add(link.from_id)
    }
  }

  const userLinks = links.filter((l) => l.relation !== "INVOLVES")

  const eventInvolvedEntities = new Map<number, Array<{ id: number; label: string }>>()
  for (const link of links) {
    if (link.relation === "INVOLVES" && link.from_type === "Event" && link.to_type === "Entity") {
      const list = eventInvolvedEntities.get(link.from_id) ?? []
      list.push({ id: link.to_id, label: link.to_label })
      eventInvolvedEntities.set(link.from_id, list)
    }
  }

  const relationPartIds = new Map<string, Set<number>>()
  for (const link of userLinks) {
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
    ? userLinks.filter((link) => {
        const key = `${link.from_id}-${link.to_id}-${link.relation}`
        return relationPartIds.get(key)?.has(selectedPartId)
      })
    : userLinks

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
                      {missingEntities.length > 0 && (onFindEntities || onFindEntitiesBatch) && (
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between rounded-md border border-amber-300 bg-amber-50/50 px-2 py-1.5 text-[11px]">
                            <span className="text-amber-700">
                              {missingEntities.length} event{missingEntities.length > 1 ? "s" : ""} without entities
                            </span>
                            <div className="flex items-center gap-1">
                              {missingEntities.length > 1 && onFindEntitiesBatch && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-5 text-[10px] px-1.5"
                                  disabled={findingEntitiesEventId !== null}
                                  onClick={() => onFindEntitiesBatch(missingEntities)}
                                >
                                  {findingEntitiesEventId !== null ? <Loader2 className="h-2.5 w-2.5 animate-spin" /> : "Fix all"}
                                </Button>
                              )}
                              {onFindEntities && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-5 text-[10px] px-1.5"
                                  disabled={findingEntitiesEventId !== null}
                                  onClick={() => onFindEntities(firstMissing.eventId, firstMissing.partId)}
                                >
                                  {findingEntitiesEventId !== null ? <Loader2 className="h-2.5 w-2.5 animate-spin" /> : "Find entities"}
                                </Button>
                              )}
                            </div>
                          </div>
                        </div>
                      )}
                      {followUpDebug && (
                        <div className="rounded-md border bg-card p-2 text-[11px] space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="font-medium text-muted-foreground">
                              Find Entities ({followUpDebug.results.length} event{followUpDebug.results.length > 1 ? "s" : ""})
                            </span>
                            <button
                              className="text-[10px] text-muted-foreground hover:text-foreground"
                              onClick={onClearFollowUpDebug}
                            >
                              ×
                            </button>
                          </div>
                          {followUpDebug.results.map((res, ri) => (
                            <div key={ri} className="space-y-0.5">
                              <div className="text-[10px] font-medium text-muted-foreground flex items-center gap-1">
                                <span>#{res.eventLabel}</span>
                                <span className="text-[9px]">({res.entities_found} found)</span>
                              </div>
                              {res.entities.length === 0 ? (
                                <div className="text-[10px] text-muted-foreground pl-1">No entities found.</div>
                              ) : (
                                res.entities.map((e, i) => (
                                  <div key={i} className="flex items-center gap-1 pl-1.5">
                                    <span className="text-xs">{e.label}</span>
                                    <span className="text-[9px] text-muted-foreground">
                                      {e.type}{e.role ? ` (${e.role})` : ""}{e.is_new === false ? " ✓" : ""}
                                    </span>
                                  </div>
                                ))
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                      {filteredEvents.map(event => {
                        const hasEntity = eventsWithEntity.has(event.id)
                        const involvedEntities = eventInvolvedEntities.get(event.id)
                        const managing = managingEventId === event.id
                        return (
                          <div key={event.id}>
                            <div className="flex items-center gap-1">
                              <div className="flex-1 min-w-0">
                                <ItemCard
                                  id={event.id}
                                  label={event.label || "Unnamed"}
                                  subtitle={event.type || "Unspecified"}
                                  onClick={() => onNavigateToItem("event", event.id)}
                                  dataItemId={`event-${event.id}`}
                                />
                                {involvedEntities && involvedEntities.length > 0 && (
                                  <div className="mt-0.5 px-2.5 text-[10px] text-muted-foreground">
                                    entities: {involvedEntities.map(e => e.label).join(", ")}
                                  </div>
                                )}
                              </div>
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
                              <button
                                className="shrink-0 rounded p-0.5 text-muted-foreground hover:text-foreground hover:bg-accent"
                                onClick={() => setManagingEventId(managing ? null : event.id)}
                                title="Manage involved entities"
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>
                            {managing && (
                              <div className="mt-1 rounded-md border bg-card p-1.5 space-y-0.5 max-h-40 overflow-y-auto">
                                <div className="flex items-center justify-between px-1 pb-0.5">
                                  <span className="text-[10px] font-medium text-muted-foreground">Involved Entities</span>
                                  <button
                                    className="text-muted-foreground hover:text-foreground"
                                    onClick={() => setManagingEventId(null)}
                                  >
                                    <X className="h-2.5 w-2.5" />
                                  </button>
                                </div>
                                {entities.length === 0 ? (
                                  <div className="px-1 text-[10px] text-muted-foreground">No entities yet.</div>
                                ) : (
                                  entities.map((entity) => {
                                    const isInvolved = involvedEntities?.some(e => e.id === entity.id) ?? false
                                    return (
                                      <button
                                        key={entity.id}
                                        type="button"
                                        onClick={() => {
                                          const current = involvedEntities?.map(e => e.id) ?? []
                                          const next = isInvolved
                                            ? current.filter(id => id !== entity.id)
                                            : [...current, entity.id]
                                          updateEventMutation.mutate({
                                            id: event.id,
                                            payload: { involved_entity_ids: next },
                                          })
                                        }}
                                        className={`flex w-full items-center gap-1.5 rounded px-1.5 py-1 text-[11px] text-left transition-colors ${
                                          isInvolved
                                            ? "bg-primary/10 text-primary"
                                            : "text-muted-foreground hover:bg-accent"
                                        }`}
                                      >
                                        <span className="text-[9px]">{isInvolved ? "✓" : "+"}</span>
                                        {entity.label || `Entity #${entity.id}`}
                                        {entity.type && <span className="text-muted-foreground">({entity.type})</span>}
                                      </button>
                                    )
                                  })
                                )}
                              </div>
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
