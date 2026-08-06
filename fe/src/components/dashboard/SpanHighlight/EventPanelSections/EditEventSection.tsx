import { useState } from "react"

import { Pencil, Plus, Save, Trash2, X } from "lucide-react"

import type { AnnotationNode, Entity } from "@/types"
import { useUpdateEventMutation, useUpdateSpanMutation } from "@/api/knowledge"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { SectionHeader } from "@/components/ui/section-header"
import { SectionDivider } from "@/components/ui/section-divider"
import { Badge } from "@/components/ui/badge"

type EditEventSectionProps = {
  event: AnnotationNode
  span: { span_id: number; start_offset: number; end_offset: number }
  entities?: Entity[]
}

export function EditEventSection({ event, span, entities }: EditEventSectionProps) {
  const [editing, setEditing] = useState<"event" | "offsets" | null>(null)
  const [managingEntities, setManagingEntities] = useState(false)
  const updateEventMutation = useUpdateEventMutation()
  const updateSpanMutation = useUpdateSpanMutation()

  const [label, setLabel] = useState(event.label)
  const [type, setType] = useState(event.type ?? "")
  const [startOffset, setStartOffset] = useState(span.start_offset)
  const [endOffset, setEndOffset] = useState(span.end_offset)
  const [editProps, setEditProps] = useState<Record<string, string>>(() => {
    const p = event.properties
    if (!p || typeof p !== "object") return {}
    return Object.fromEntries(
      Object.entries(p as Record<string, unknown>).map(([k, v]) => [k, String(v ?? "")]),
    )
  })
  const [newPropKey, setNewPropKey] = useState("")
  const [newPropVal, setNewPropVal] = useState("")

  const handleSaveEvent = () => {
    const updates: { label?: string; type?: string; properties?: Record<string, unknown> } = {}
    if (label !== event.label) updates.label = label
    if (type !== event.type) updates.type = type || undefined
    const cleanProps = Object.fromEntries(
      Object.entries(editProps).filter(([, v]) => v !== ""),
    )
    if (JSON.stringify(cleanProps) !== JSON.stringify(event.properties ?? {})) {
      updates.properties = Object.keys(cleanProps).length ? cleanProps : undefined
    }
    if (Object.keys(updates).length > 0) {
      updateEventMutation.mutate({ id: event.id, payload: updates }, {
        onSuccess: () => setEditing(null),
      })
    } else {
      setEditing(null)
    }
  }

  const handleSaveOffsets = () => {
    const updates: { start_offset?: number; end_offset?: number } = {}
    if (startOffset !== span.start_offset) updates.start_offset = startOffset
    if (endOffset !== span.end_offset) updates.end_offset = endOffset
    if (Object.keys(updates).length > 0) {
      updateSpanMutation.mutate({ id: span.span_id, payload: updates }, {
        onSuccess: () => setEditing(null),
      })
    } else {
      setEditing(null)
    }
  }

  if (editing === "event") {
    return (
      <SectionDivider spacing="md">
        <SectionHeader>Edit Event</SectionHeader>
        <Field>
          <FieldLabel>Label</FieldLabel>
          <Input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            className="h-7 text-xs"
          />
        </Field>
        <Field>
          <FieldLabel>Type</FieldLabel>
          <Input
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="h-7 text-xs"
            placeholder="e.g. Meeting, Action"
          />
        </Field>
        <SectionDivider spacing="sm" />
        <SectionHeader>Entities</SectionHeader>
        <div className="flex flex-wrap gap-0.5 max-h-24 overflow-y-auto">
          {entities?.map((entity) => {
            const isInvolved = event.involved_entity_ids.includes(entity.id)
            return (
              <button
                key={entity.id}
                type="button"
                onClick={() => {
                  const current = [...event.involved_entity_ids]
                  const next = isInvolved
                    ? current.filter((id) => id !== entity.id)
                    : [...current, entity.id]
                  updateEventMutation.mutate({
                    id: event.id,
                    payload: { involved_entity_ids: next },
                  })
                }}
                className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] transition-colors ${
                  isInvolved
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-accent"
                }`}
              >
                <span className="text-[8px]">{isInvolved ? "✓" : "+"}</span>
                {entity.label || `#${entity.id}`}
              </button>
            )
          })}
        </div>
        <SectionDivider spacing="sm" />
        <SectionHeader>Properties</SectionHeader>
        {Object.entries(editProps).map(([key, val]) => (
          <div key={key} className="flex items-center gap-1">
            <Input value={key} disabled className="h-7 text-xs w-24 shrink-0" />
            <Input
              value={val}
              onChange={(e) => setEditProps((prev) => ({ ...prev, [key]: e.target.value }))}
              className="h-7 text-xs flex-1"
              placeholder="Value"
            />
            <Button
              size="icon-xs"
              variant="ghost"
              onClick={() => setEditProps((prev) => {
                const next = { ...prev }
                delete next[key]
                return next
              })}
              className="h-6 w-6 text-muted-foreground hover:text-destructive"
            >
              <Trash2 className="h-3 w-3" />
            </Button>
          </div>
        ))}
        <div className="flex items-center gap-1">
          <Input
            value={newPropKey}
            onChange={(e) => setNewPropKey(e.target.value)}
            className="h-7 text-xs w-24"
            placeholder="Key"
          />
          <Input
            value={newPropVal}
            onChange={(e) => setNewPropVal(e.target.value)}
            className="h-7 text-xs flex-1"
            placeholder="Value"
          />
          <Button
            size="icon-xs"
            variant="ghost"
            onClick={() => {
              if (newPropKey.trim()) {
                setEditProps((prev) => ({ ...prev, [newPropKey.trim()]: newPropVal }))
                setNewPropKey("")
                setNewPropVal("")
              }
            }}
            disabled={!newPropKey.trim()}
            className="h-6 w-6"
          >
            <Plus className="h-3 w-3" />
          </Button>
        </div>
        <div className="flex items-center gap-1.5">
          <Button
            size="xs"
            variant="default"
            onClick={handleSaveEvent}
            disabled={updateEventMutation.isPending}
            className="h-6 text-[10px]"
          >
            <Save className="h-2.5 w-2.5 mr-1" />
            Save
          </Button>
          <Button
            size="xs"
            variant="ghost"
            onClick={() => setEditing(null)}
            className="h-6 text-[10px]"
          >
            <X className="h-2.5 w-2.5 mr-1" />
            Cancel
          </Button>
        </div>
      </SectionDivider>
    )
  }

  if (editing === "offsets") {
    return (
      <SectionDivider spacing="md">
        <SectionHeader>Edit Span Offsets</SectionHeader>
        <div className="grid grid-cols-2 gap-2">
          <Field>
            <FieldLabel>Start</FieldLabel>
            <Input
              type="number"
              value={startOffset}
              onChange={(e) => setStartOffset(Number(e.target.value))}
              className="h-7 text-xs"
            />
          </Field>
          <Field>
            <FieldLabel>End</FieldLabel>
            <Input
              type="number"
              value={endOffset}
              onChange={(e) => setEndOffset(Number(e.target.value))}
              className="h-7 text-xs"
            />
          </Field>
        </div>
        <div className="flex items-center gap-1.5">
          <Button
            size="xs"
            variant="default"
            onClick={handleSaveOffsets}
            disabled={updateSpanMutation.isPending}
            className="h-6 text-[10px]"
          >
            <Save className="h-2.5 w-2.5 mr-1" />
            Save
          </Button>
          <Button
            size="xs"
            variant="ghost"
            onClick={() => setEditing(null)}
            className="h-6 text-[10px]"
          >
            <X className="h-2.5 w-2.5 mr-1" />
            Cancel
          </Button>
        </div>
      </SectionDivider>
    )
  }

  const involvedEntities = entities?.filter((e) => event.involved_entity_ids.includes(e.id)) ?? []

  return (
    <>
      {involvedEntities.length > 0 && (
        <SectionDivider spacing="sm">
          <SectionHeader>Entities</SectionHeader>
          <div className="flex flex-wrap gap-1">
            {involvedEntities.map((entity) => (
              <Badge key={entity.id} variant="secondary" className="text-[10px] h-5 px-1.5">
                {entity.label || `#${entity.id}`}
              </Badge>
            ))}
          </div>
        </SectionDivider>
      )}
      <SectionDivider className="flex items-center gap-2 !space-y-0">
        <Button
          size="xs"
          variant="ghost"
          onClick={() => setEditing("event")}
          className="h-6 text-[10px] px-2"
        >
          <Pencil className="h-2.5 w-2.5 mr-1" />
          Edit Event
        </Button>
        <Button
          size="xs"
          variant="ghost"
          onClick={() => setEditing("offsets")}
          className="h-6 text-[10px] px-2"
        >
          <Pencil className="h-2.5 w-2.5 mr-1" />
          Edit Offsets
        </Button>
        {entities && entities.length > 0 && (
          <Button
            size="xs"
            variant="ghost"
            onClick={() => setManagingEntities((v) => !v)}
            className="h-6 text-[10px] px-2"
          >
            <Plus className="h-2.5 w-2.5 mr-1" />
            Entities
          </Button>
        )}
      </SectionDivider>
      {managingEntities && (
        <SectionDivider spacing="sm">
          <SectionHeader>Manage Entities</SectionHeader>
          <div className="flex flex-col gap-0.5 max-h-32 overflow-y-auto">
            {entities!.map((entity) => {
              const isInvolved = event.involved_entity_ids.includes(entity.id)
              return (
                <button
                  key={entity.id}
                  type="button"
                  onClick={() => {
                    const current = [...event.involved_entity_ids]
                    const next = isInvolved
                      ? current.filter((id) => id !== entity.id)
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
            })}
          </div>
        </SectionDivider>
      )}
    </>
  )
}
