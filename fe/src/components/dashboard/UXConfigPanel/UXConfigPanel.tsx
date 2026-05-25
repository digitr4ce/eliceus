import { useEffect, useRef, useState } from "react"

import { Palette, Save } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { SectionHeader } from "@/components/ui/section-header"
import type { Collection, Entity, Event, Link, UpdateCollectionPayload } from "@/types"
import { DEFAULT_ENTITY_TYPE_COLORS, DEFAULT_EVENT_TYPE_COLORS, DEFAULT_RELATION_TYPE_COLORS } from "@/lib/colors"
import { generateColorForType } from "@/lib/colors"

type UXConfigPanelProps = {
  collection: Collection
  entities: Entity[]
  events: Event[]
  links: Link[]
  onUpdate: (id: number, payload: UpdateCollectionPayload) => void
  isSaving?: boolean
}

function collectTypes(entities: Entity[], events: Event[]) {
  const entityTypes = new Set<string>()
  const eventTypes = new Set<string>()
  for (const e of entities) {
    if (e.type) entityTypes.add(e.type)
  }
  for (const e of events) {
    if (e.type) eventTypes.add(e.type)
  }
  return { entityTypes: Array.from(entityTypes), eventTypes: Array.from(eventTypes) }
}

// TODO: Maybe we get rid of this and just randomly initialize colors for each collection
function computeColors(
  entityTypes: string[],
  eventTypes: string[],
  existingColors: Record<string, string>,
): Record<string, string> {
  const allTypes = [...entityTypes, ...eventTypes]
  const result: Record<string, string> = { ...existingColors }

  for (const type of allTypes) {
    if (result[type]) continue
    if (type in DEFAULT_ENTITY_TYPE_COLORS) {
      result[type] = DEFAULT_ENTITY_TYPE_COLORS[type]
    } else if (type in DEFAULT_EVENT_TYPE_COLORS) {
      result[type] = DEFAULT_EVENT_TYPE_COLORS[type]
    } else {
      result[type] = generateColorForType(type)
    }
  }

  return result
}

function computeRelationColors(
  relationTypes: string[],
  existingColors: Record<string, string>,
): Record<string, string> {
  const result: Record<string, string> = { ...existingColors }
  for (const type of relationTypes) {
    if (result[type]) continue
    if (type in DEFAULT_RELATION_TYPE_COLORS) {
      result[type] = DEFAULT_RELATION_TYPE_COLORS[type]
    } else {
      result[type] = generateColorForType(type)
    }
  }
  return result
}

export function UXConfigPanel({ collection, entities, events, links, onUpdate, isSaving }: UXConfigPanelProps) {
  const derived = collectTypes(entities, events)
  const relationTypes = Array.from(new Set(links.map((l) => l.relation)))

  const mergedEntityTypes = Array.from(new Set([...collection.entity_types, ...derived.entityTypes]))
  const mergedEventTypes = Array.from(new Set([...collection.event_types, ...derived.eventTypes]))
  const typesKey = [...mergedEntityTypes, ...mergedEventTypes, ...relationTypes].join(",")
  const existingColors = collection.entity_type_colors ?? {}
  const existingRelationColors = collection.relation_type_colors ?? {}

  const initialColors = computeColors(mergedEntityTypes, mergedEventTypes, existingColors)
  const [colors, setColors] = useState<Record<string, string>>(initialColors)
  const [relationColors, setRelationColors] = useState<Record<string, string>>(() =>
    computeRelationColors(relationTypes, existingRelationColors),
  )
  const [entityBorderColor, setEntityBorderColor] = useState(collection.entity_border_color ?? "")
  const [eventBorderColor, setEventBorderColor] = useState(collection.event_border_color ?? "")
  const [relationBorderColor, setRelationBorderColor] = useState(collection.relation_border_color ?? "")
  const hasAutoSavedRef = useRef(false)

  useEffect(() => {
    if (hasAutoSavedRef.current) return
    const missing = [...mergedEntityTypes, ...mergedEventTypes, ...relationTypes].filter((t) => !existingColors[t])
    if (missing.length === 0 && relationTypes.every((t) => existingRelationColors[t])) {
      hasAutoSavedRef.current = true
      return
    }

    const computed = computeColors(mergedEntityTypes, mergedEventTypes, existingColors)
    hasAutoSavedRef.current = true
    onUpdate(collection.id, { entity_type_colors: computed })
  }, [collection.id, typesKey, collection.entity_type_colors, onUpdate])

  const handleColorChange = (type: string, color: string) => {
    setColors((prev) => ({ ...prev, [type]: color }))
  }

  const handleResetColor = (type: string) => {
    let fallback = DEFAULT_ENTITY_TYPE_COLORS[type] ?? DEFAULT_EVENT_TYPE_COLORS[type] ?? null
    if (!fallback) {
      fallback = generateColorForType(type)
    }
    setColors((prev) => ({ ...prev, [type]: fallback }))
  }

  const handleSave = () => {
    const payload: UpdateCollectionPayload = {
      entity_type_colors: Object.keys(colors).length > 0 ? colors : null,
      entity_border_color: entityBorderColor || null,
      event_border_color: eventBorderColor || null,
      relation_type_colors: Object.keys(relationColors).length > 0 ? relationColors : null,
      relation_border_color: relationBorderColor || null,
    }
    onUpdate(collection.id, payload)
  }

  const hasEntityTypes = mergedEntityTypes.length > 0
  const hasEventTypes = mergedEventTypes.length > 0

  if (!hasEntityTypes && !hasEventTypes) {
    return (
      <div className="p-4 text-center text-xs text-muted-foreground">
        No entity or event types configured. Add types in the Prompts panel first.
      </div>
    )
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        handleSave()
      }}
    >
      <FieldGroup>
        {hasEntityTypes && (
          <Field>
            <FieldLabel className="flex items-center gap-1.5">
              <Palette className="h-3.5 w-3.5" />
              Entity Type Colors
            </FieldLabel>
            <div className="space-y-2 pt-1">
              {mergedEntityTypes.map((type) => {
                const currentColor = colors[type] ?? "#94a3b8"

                return (
                  <div key={type} className="flex items-center gap-2">
                    <span className="text-xs w-24 truncate">{type}</span>
                    <input
                      type="color"
                      value={currentColor}
                      onChange={(e) => handleColorChange(type, e.target.value)}
                      className="h-6 w-8 rounded cursor-pointer border-0 p-0"
                    />
                    <span className="text-[10px] text-muted-foreground font-mono w-16">
                      {currentColor}
                    </span>
                    <button
                      type="button"
                      className="text-[10px] text-muted-foreground hover:text-foreground transition-colors"
                      onClick={() => handleResetColor(type)}
                      title="Reset to default"
                    >
                      Reset
                    </button>
                  </div>
                )
              })}
            </div>
          </Field>
        )}

        {hasEventTypes && (
          <Field>
            <SectionHeader>Event Type Colors</SectionHeader>
            <div className="space-y-2 pt-1">
              {mergedEventTypes.map((type) => {
                const currentColor = colors[type] ?? "#94a3b8"

                return (
                  <div key={type} className="flex items-center gap-2">
                    <span className="text-xs w-24 truncate">{type}</span>
                    <input
                      type="color"
                      value={currentColor}
                      onChange={(e) => handleColorChange(type, e.target.value)}
                      className="h-6 w-8 rounded cursor-pointer border-0 p-0"
                    />
                    <span className="text-[10px] text-muted-foreground font-mono w-16">
                      {currentColor}
                    </span>
                    <button
                      type="button"
                      className="text-[10px] text-muted-foreground hover:text-foreground transition-colors"
                      onClick={() => handleResetColor(type)}
                      title="Reset to default"
                    >
                      Reset
                    </button>
                  </div>
                )
              })}
            </div>
          </Field>
        )}

        {relationTypes.length > 0 && (
          <Field>
            <SectionHeader>Relation Type Colors</SectionHeader>
            <div className="space-y-2 pt-1">
              {relationTypes.map((type) => {
                const currentColor = relationColors[type] ?? "#94a3b8"

                return (
                  <div key={type} className="flex items-center gap-2">
                    <span className="text-xs w-24 truncate">{type}</span>
                    <input
                      type="color"
                      value={currentColor}
                      onChange={(e) =>
                        setRelationColors((prev) => ({ ...prev, [type]: e.target.value }))
                      }
                      className="h-6 w-8 rounded cursor-pointer border-0 p-0"
                    />
                    <span className="text-[10px] text-muted-foreground font-mono w-16">
                      {currentColor}
                    </span>
                    <button
                      type="button"
                      className="text-[10px] text-muted-foreground hover:text-foreground transition-colors"
                      onClick={() => {
                        const fallback =
                          DEFAULT_RELATION_TYPE_COLORS[type] ?? generateColorForType(type)
                        setRelationColors((prev) => ({ ...prev, [type]: fallback }))
                      }}
                      title="Reset to default"
                    >
                      Reset
                    </button>
                  </div>
                )
              })}
            </div>
          </Field>
        )}

        <Field>
          <FieldLabel className="flex items-center gap-1.5">
            <Palette className="h-3.5 w-3.5" />
            Border Colors
          </FieldLabel>
          <div className="space-y-2 pt-1">
            <div className="flex items-center gap-2">
              <span className="text-xs w-24">Entities</span>
              <input
                type="color"
                value={entityBorderColor || "#94a3b8"}
                onChange={(e) => setEntityBorderColor(e.target.value)}
                className="h-6 w-8 rounded cursor-pointer border-0 p-0"
              />
              <span className="text-[10px] text-muted-foreground font-mono w-16">
                {entityBorderColor || "default"}
              </span>
              {entityBorderColor && (
                <button
                  type="button"
                  className="text-[10px] text-muted-foreground hover:text-foreground transition-colors"
                  onClick={() => setEntityBorderColor("")}
                  title="Reset to default"
                >
                  Reset
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs w-24">Events</span>
              <input
                type="color"
                value={eventBorderColor || "#94a3b8"}
                onChange={(e) => setEventBorderColor(e.target.value)}
                className="h-6 w-8 rounded cursor-pointer border-0 p-0"
              />
              <span className="text-[10px] text-muted-foreground font-mono w-16">
                {eventBorderColor || "default"}
              </span>
              {eventBorderColor && (
                <button
                  type="button"
                  className="text-[10px] text-muted-foreground hover:text-foreground transition-colors"
                  onClick={() => setEventBorderColor("")}
                  title="Reset to default"
                >
                  Reset
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs w-24">Relations</span>
              <input
                type="color"
                value={relationBorderColor || "#94a3b8"}
                onChange={(e) => setRelationBorderColor(e.target.value)}
                className="h-6 w-8 rounded cursor-pointer border-0 p-0"
              />
              <span className="text-[10px] text-muted-foreground font-mono w-16">
                {relationBorderColor || "default"}
              </span>
              {relationBorderColor && (
                <button
                  type="button"
                  className="text-[10px] text-muted-foreground hover:text-foreground transition-colors"
                  onClick={() => setRelationBorderColor("")}
                  title="Reset to default"
                >
                  Reset
                </button>
              )}
            </div>
          </div>
        </Field>

        <Button type="submit" size="sm" className="w-full" disabled={isSaving}>
          <Save className="h-3.5 w-3.5 mr-1.5" />
          {isSaving ? "Saving..." : "Save Colors"}
        </Button>
      </FieldGroup>
    </form>
  )
}
