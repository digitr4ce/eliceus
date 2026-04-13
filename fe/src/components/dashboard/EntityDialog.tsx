import { useState } from "react"

import { toast } from "sonner"

import { useCreateEntityFromSpanMutation } from "@/api/knowledge"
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

type EntityDialogProps = {
  documentPartId: number | null
  selection: TextSelection | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function EntityDialog({
  documentPartId,
  selection,
  open,
  onOpenChange,
}: EntityDialogProps) {
  const [label, setLabel] = useState("")
  const [type, setType] = useState("")
  const createEntityMutation = useCreateEntityFromSpanMutation()

  const handleSubmit = async () => {
    if (!documentPartId || !selection) return
    try {
      await createEntityMutation.mutateAsync({
        document_part_id: documentPartId,
        start_offset: selection.start,
        end_offset: selection.end,
        text: selection.text,
        label: label || null,
        type: type || null,
      })
      toast.success("Entity created.")
      onOpenChange(false)
      setLabel("")
      setType("")
    } catch (error: unknown) {
      const msg = AppError.fromUnknown(error).message
      console.error(msg)
      toast.error("Failed to create entity", { description: msg })
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create Entity</DialogTitle>
          <DialogDescription>
            Create an entity from the selected text.
          </DialogDescription>
        </DialogHeader>
        <FormGrid>
          <FormField>
            <Label htmlFor="entity-label">Label (optional)</Label>
            <Input
              id="entity-label"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Auto-uses selection text"
            />
          </FormField>
          <FormField>
            <Label htmlFor="entity-type">Type</Label>
            <Input
              id="entity-type"
              value={type}
              onChange={(e) => setType(e.target.value)}
              placeholder="Person, Organization, Location..."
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
            disabled={!documentPartId || !selection?.text || createEntityMutation.isPending}
            variant="outline"
          >
            {createEntityMutation.isPending ? "Creating..." : "Create Entity"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
