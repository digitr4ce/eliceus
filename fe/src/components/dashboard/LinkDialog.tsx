import { useState } from "react"

import { useCreateLinkMutation } from "@/api/knowledge"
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { Entity, Event } from "@/types"

type LinkDialogProps = {
  entities: Entity[]
  events: Event[]
  open: boolean
  onOpenChange: (open: boolean) => void
  onStatus: (status: string | null) => void
}

export function LinkDialog({
  entities,
  events,
  open,
  onOpenChange,
  onStatus,
}: LinkDialogProps) {
  const [linkRelation, setLinkRelation] = useState("RELATED")
  const [fromType, setFromType] = useState("entity")
  const [toType, setToType] = useState("entity")
  const [fromId, setFromId] = useState("")
  const [toId, setToId] = useState("")
  const createLinkMutation = useCreateLinkMutation()

  const handleSubmit = async () => {
    if (!fromId || !toId) return
    onStatus(null)
    try {
      await createLinkMutation.mutateAsync({
        from_type: fromType,
        from_id: Number.parseInt(fromId, 10),
        to_type: toType,
        to_id: Number.parseInt(toId, 10),
        relation: linkRelation,
      })
      onStatus("Link created.")
      onOpenChange(false)
      setFromId("")
      setToId("")
      setLinkRelation("RELATED")
    } catch (error: unknown) {
      onStatus(AppError.fromUnknown(error).message)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create Link</DialogTitle>
          <DialogDescription>
            Link entities and events together in the graph.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-2">
          <div className="grid gap-2">
            <Label>From Type</Label>
            <Select value={fromType} onValueChange={(v) => { setFromType(v); setFromId("") }}>
              <SelectTrigger className="bg-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-white">
                <SelectItem value="entity">Entity</SelectItem>
                <SelectItem value="event">Event</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label>From</Label>
            <Select value={fromId} onValueChange={setFromId}>
              <SelectTrigger className="bg-white">
                <SelectValue placeholder={`Select ${fromType}`} />
              </SelectTrigger>
              <SelectContent className="bg-white">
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
          </div>
          <div className="grid gap-2">
            <Label>To Type</Label>
            <Select value={toType} onValueChange={(v) => { setToType(v); setToId("") }}>
              <SelectTrigger className="bg-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-white">
                <SelectItem value="entity">Entity</SelectItem>
                <SelectItem value="event">Event</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label>To</Label>
            <Select value={toId} onValueChange={setToId}>
              <SelectTrigger className="bg-white">
                <SelectValue placeholder={`Select ${toType}`} />
              </SelectTrigger>
              <SelectContent className="bg-white">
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
          </div>
          <div className="grid gap-2">
            <Label htmlFor="link-relation">Relation</Label>
            <Input
              id="link-relation"
              value={linkRelation}
              onChange={(e) => setLinkRelation(e.target.value)}
              placeholder="RELATED"
              className="bg-white"
            />
          </div>
        </div>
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
