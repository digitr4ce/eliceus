import { useState } from "react"

import { Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"

import { useCreateEventFromSpanMutation } from "@/api/knowledge"
import { AppError } from "@/api/errors"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { FormField, FormGrid } from "@/components/ui/form-field"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { TextPreview } from "@/components/ui/text-preview"
import { SectionHeader } from "@/components/ui/section-header"
import type { Entity } from "@/types"
import type { TextSelection } from "@/hooks/useSelection"

type EventDialogProps = {
  documentPartId: number | null
  selection: TextSelection | null
  entities: Entity[]
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function EventDialog({
  documentPartId,
  selection,
  entities,
  open,
  onOpenChange,
}: EventDialogProps) {
  const [label, setLabel] = useState("")
  const [type, setType] = useState("")
  const [fromEntityId, setFromEntityId] = useState("")
  const [toEntityId, setToEntityId] = useState("")
  const [properties, setProperties] = useState<Record<string, string>>({})
  const [newPropKey, setNewPropKey] = useState("")
  const [newPropVal, setNewPropVal] = useState("")
  const createEventMutation = useCreateEventFromSpanMutation()

  const handleSubmit = async () => {
    if (!documentPartId || !selection) return
    const cleanProps = Object.fromEntries(
      Object.entries(properties).filter(([, v]) => v !== ""),
    )
    try {
      await createEventMutation.mutateAsync({
        document_part_id: documentPartId,
        start_offset: selection.start,
        end_offset: selection.end,
        text: selection.text,
        label: label || null,
        type: type || null,
        properties: Object.keys(cleanProps).length ? cleanProps : null,
        from_entity_id: fromEntityId ? Number(fromEntityId) : undefined,
        to_entity_id: toEntityId ? Number(toEntityId) : undefined,
      })
      toast.success("Event created.")
      onOpenChange(false)
      setLabel("")
      setType("")
      setFromEntityId("")
      setToEntityId("")
      setProperties({})
    } catch (error: unknown) {
      const msg = AppError.fromUnknown(error).message
      console.error(msg)
      toast.error("Failed to create event", { description: msg })
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create Event</DialogTitle>
          <DialogDescription>
            Create an event from the selected text.
          </DialogDescription>
        </DialogHeader>
        <FormGrid>
          <FormField>
            <Label htmlFor="event-label">Label (optional)</Label>
            <Input
              id="event-label"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Auto-uses selection text"
            />
          </FormField>
          <FormField>
            <Label htmlFor="event-type">Type</Label>
            <Input
              id="event-type"
              value={type}
              onChange={(e) => setType(e.target.value)}
              placeholder="Meeting, Contract, Incident..."
            />
          </FormField>
          {entities.length > 0 && (
            <>
              <FormField>
                <Label>From Entity</Label>
                <Select value={fromEntityId} onValueChange={setFromEntityId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select source entity" />
                  </SelectTrigger>
                  <SelectContent>
                    {entities.map((e) => (
                      <SelectItem key={e.id} value={String(e.id)}>
                        {e.label || `Entity #${e.id}`}{e.type ? ` (${e.type})` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormField>
              <FormField>
                <Label>To Entity</Label>
                <Select value={toEntityId} onValueChange={setToEntityId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select target entity" />
                  </SelectTrigger>
                  <SelectContent>
                    {entities.map((e) => (
                      <SelectItem key={e.id} value={String(e.id)}>
                        {e.label || `Entity #${e.id}`}{e.type ? ` (${e.type})` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormField>
            </>
          )}
          <div className="space-y-2">
            <SectionHeader>Properties (optional)</SectionHeader>
            {Object.entries(properties).map(([key, val]) => (
              <div key={key} className="flex items-center gap-1">
                <Input value={key} disabled className="h-8 text-xs w-28 shrink-0" />
                <Input
                  value={val}
                  onChange={(e) => setProperties((prev) => ({ ...prev, [key]: e.target.value }))}
                  className="h-8 text-xs flex-1"
                  placeholder="Value"
                />
                <Button
                  type="button" size="icon" variant="ghost"
                  onClick={() => setProperties((prev) => { const n = { ...prev }; delete n[key]; return n })}
                  className="h-8 w-8 text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
            <div className="flex items-center gap-1">
              <Input value={newPropKey} onChange={(e) => setNewPropKey(e.target.value)} className="h-8 text-xs w-28" placeholder="Key" />
              <Input value={newPropVal} onChange={(e) => setNewPropVal(e.target.value)} className="h-8 text-xs flex-1" placeholder="Value" />
              <Button
                type="button" size="icon" variant="ghost"
                onClick={() => { if (newPropKey.trim()) { setProperties((prev) => ({ ...prev, [newPropKey.trim()]: newPropVal })); setNewPropKey(""); setNewPropVal("") } }}
                disabled={!newPropKey.trim()} className="h-8 w-8"
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </div>
          {selection && (
            <TextPreview>
              &ldquo;{selection.text}&rdquo; [{selection.start}, {selection.end}]
            </TextPreview>
          )}
        </FormGrid>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={!documentPartId || !selection?.text || createEventMutation.isPending}
            variant="outline"
          >
            {createEventMutation.isPending ? "Creating..." : "Create Event"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
