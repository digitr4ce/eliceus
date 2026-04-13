import { useState } from "react"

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
import { TextPreview } from "@/components/ui/text-preview"
import type { TextSelection } from "@/hooks/useSelection"

type EventDialogProps = {
  documentPartId: number | null
  selection: TextSelection | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function EventDialog({
  documentPartId,
  selection,
  open,
  onOpenChange,
}: EventDialogProps) {
  const [label, setLabel] = useState("")
  const [type, setType] = useState("")
  const createEventMutation = useCreateEventFromSpanMutation()

  const handleSubmit = async () => {
    if (!documentPartId || !selection) return
    try {
      await createEventMutation.mutateAsync({
        document_part_id: documentPartId,
        start_offset: selection.start,
        end_offset: selection.end,
        text: selection.text,
        label: label || null,
        type: type || null,
      })
      toast.success("Event created.")
      onOpenChange(false)
      setLabel("")
      setType("")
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