import { useState } from "react"

import { toast } from "sonner"

import { AppError } from "@/api/errors"
import { useCreateLinkMutation } from "@/api/knowledge"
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
import type { Entity, Event } from "@/types"
import type { TextSelection } from "@/hooks/useSelection"

type LinkDialogProps = {
  entities: Entity[]
  events: Event[]
  documentPartId: number | null
  selection: TextSelection | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function LinkDialog({
  entities,
  events,
  documentPartId,
  selection,
  open,
  onOpenChange,
}: LinkDialogProps) {
  const [linkRelation, setLinkRelation] = useState("RELATED")
  const [fromType, setFromType] = useState("entity")
  const [toType, setToType] = useState("entity")
  const [fromId, setFromId] = useState("")
  const [toId, setToId] = useState("")
  const createLinkMutation = useCreateLinkMutation()

  const handleSubmit = async () => {
    if (!fromId || !toId) return
    const payload: Record<string, unknown> = {
      from_type: fromType,
      from_id: Number.parseInt(fromId, 10),
      to_type: toType,
      to_id: Number.parseInt(toId, 10),
      relation: linkRelation.toUpperCase().replace(/\s+/g, "_"),
    }
    if (documentPartId != null && selection?.text) {
      payload.document_part_id = documentPartId
      payload.start_offset = selection.start
      payload.end_offset = selection.end
      payload.text = selection.text
    }
    try {
      await createLinkMutation.mutateAsync(payload as Parameters<typeof createLinkMutation.mutateAsync>[0])
      toast.success("Relation created.")
      onOpenChange(false)
      setFromId("")
      setToId("")
      setLinkRelation("RELATED")
    } catch (error: unknown) {
      const msg = AppError.fromUnknown(error).message
      console.error(msg)
      toast.error("Failed to create relation", { description: msg })
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create Relation</DialogTitle>
          <DialogDescription>
            Link entities and events together in the graph.
          </DialogDescription>
        </DialogHeader>
        <FormGrid>
          <FormField>
            <Label>From Type</Label>
            <Select value={fromType} onValueChange={(v) => { setFromType(v); setFromId("") }}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="entity">Entity</SelectItem>
                <SelectItem value="event">Event</SelectItem>
              </SelectContent>
            </Select>
          </FormField>
          <FormField>
            <Label>From</Label>
            <Select value={fromId} onValueChange={setFromId}>
              <SelectTrigger>
                <SelectValue placeholder={`Select ${fromType}`} />
              </SelectTrigger>
              <SelectContent>
                {fromType === "entity"
                  ? entities.map((e) => (
                      <SelectItem key={e.id} value={String(e.id)}>
                        {e.label || `Entity #${e.id}`}
                      </SelectItem>
                    ))
                  : events.map((e) => (
                      <SelectItem key={e.id} value={String(e.id)}>
                        {e.label || `Event #${e.id}`}
                      </SelectItem>
                    ))}
              </SelectContent>
            </Select>
          </FormField>
          <FormField>
            <Label>To Type</Label>
            <Select value={toType} onValueChange={(v) => { setToType(v); setToId("") }}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="entity">Entity</SelectItem>
                <SelectItem value="event">Event</SelectItem>
              </SelectContent>
            </Select>
          </FormField>
          <FormField>
            <Label>To</Label>
            <Select value={toId} onValueChange={setToId}>
              <SelectTrigger>
                <SelectValue placeholder={`Select ${toType}`} />
              </SelectTrigger>
              <SelectContent>
                {toType === "entity"
                  ? entities.map((e) => (
                      <SelectItem key={e.id} value={String(e.id)}>
                        {e.label || `Entity #${e.id}`}
                      </SelectItem>
                    ))
                  : events.map((e) => (
                      <SelectItem key={e.id} value={String(e.id)}>
                        {e.label || `Event #${e.id}`}
                      </SelectItem>
                    ))}
              </SelectContent>
            </Select>
          </FormField>
          <FormField>
            <Label htmlFor="link-relation">Relation</Label>
            <Input
              id="link-relation"
              value={linkRelation}
              onChange={(e) => setLinkRelation(e.target.value)}
              placeholder="RELATED"
              className="bg-white"
            />
          </FormField>
        </FormGrid>
        {selection?.text && (
          <TextPreview className="mt-2">
            &ldquo;{selection.text}&rdquo; [{selection.start}, {selection.end}]
          </TextPreview>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={!fromId || !toId || createLinkMutation.isPending}
          >
            {createLinkMutation.isPending ? "Creating..." : "Create Link"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}