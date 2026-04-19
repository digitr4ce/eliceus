import { useState } from "react"

import { Pencil, Save, X } from "lucide-react"

import type { AnnotationNode } from "@/types"
import {
  useUpdateEntityMutation,
  useUpdateSpanMutation,
} from "@/api/knowledge"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { SectionHeader } from "@/components/ui/section-header"
import { SectionDivider } from "@/components/ui/section-divider"

type EditEntitySectionProps = {
  entity: AnnotationNode
  span: { span_id: number; start_offset: number; end_offset: number }
}

export function EditEntitySection({ entity, span }: EditEntitySectionProps) {
  const [editing, setEditing] = useState<"entity" | "offsets" | null>(null)
  const updateEntityMutation = useUpdateEntityMutation()
  const updateSpanMutation = useUpdateSpanMutation()

  const [label, setLabel] = useState(entity.label)
  const [type, setType] = useState(entity.type ?? "")
  const [startOffset, setStartOffset] = useState(span.start_offset)
  const [endOffset, setEndOffset] = useState(span.end_offset)

  const handleSaveEntity = () => {
    const updates: { label?: string; type?: string } = {}
    if (label !== entity.label) updates.label = label
    if (type !== entity.type) updates.type = type || undefined
    if (Object.keys(updates).length > 0) {
      updateEntityMutation.mutate({ id: entity.id, payload: updates }, {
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

  if (editing === "entity") {
    return (
      <SectionDivider spacing="md">
        <SectionHeader>
          Edit Entity
        </SectionHeader>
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
            placeholder="e.g. Person, Organization"
          />
        </Field>
        <div className="flex items-center gap-1.5">
          <Button
            size="xs"
            variant="default"
            onClick={handleSaveEntity}
            disabled={updateEntityMutation.isPending}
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
        <SectionHeader>
          Edit Span Offsets
        </SectionHeader>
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

  return (
    <SectionDivider className="flex items-center gap-2 !space-y-0">
      <Button
        size="xs"
        variant="ghost"
        onClick={() => setEditing("entity")}
        className="h-6 text-[10px] px-2"
      >
        <Pencil className="h-2.5 w-2.5 mr-1" />
        Edit Entity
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
    </SectionDivider>
  )
}
