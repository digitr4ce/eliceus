import { useState } from "react"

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
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { TextSelection } from "@/hooks/useSelection"

type EventDialogProps = {
  documentId: number | null
  selection: TextSelection | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onStatus: (status: string | null) => void
}

export function EventDialog({
  documentId,
  selection,
  open,
  onOpenChange,
  onStatus,
}: EventDialogProps) {
  const [label, setLabel] = useState("")
  const [type, setType] = useState("")
  const createEventMutation = useCreateEventFromSpanMutation()

  const handleSubmit = async () => {
    if (!documentId || !selection) return
    onStatus(null)
    try {
      await createEventMutation.mutateAsync({
        document_id: documentId,
        start_offset: selection.start,
        end_offset: selection.end,
        text: selection.text,
        label: label || null,
        type: type || null,
      })
      onStatus("Event created.")
      onOpenChange(false)
      setLabel("")
      setType("")
    } catch (error: unknown) {
      onStatus(AppError.fromUnknown(error).message)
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
        <div className="grid gap-4 py-2">
          <div className="grid gap-2">
            <Label htmlFor="event-label">Label (optional)</Label>
            <Input
              id="event-label"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Auto-uses selection text"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="event-type">Type</Label>
            <Input
              id="event-type"
              value={type}
              onChange={(e) => setType(e.target.value)}
              placeholder="Meeting, Contract, Incident..."
            />
          </div>
          {selection && (
            <div className="rounded-md border bg-muted px-3 py-2 text-xs text-muted-foreground">
              &ldquo;{selection.text}&rdquo; [{selection.start}, {selection.end}]
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={!documentId || !selection?.text || createEventMutation.isPending}
          >
            {createEventMutation.isPending ? "Creating..." : "Create Event"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
