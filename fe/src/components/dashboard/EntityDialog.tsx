import { useState } from "react"

import { Plus, Trash2 } from "lucide-react"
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
import { SectionHeader } from "@/components/ui/section-header"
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
  const [properties, setProperties] = useState<Record<string, string>>({})
  const [newPropKey, setNewPropKey] = useState("")
  const [newPropVal, setNewPropVal] = useState("")
  const createEntityMutation = useCreateEntityFromSpanMutation()

  const handleSubmit = async () => {
    if (!documentPartId || !selection) return
    // TODO: Not entirely sure we want to be doing this.
    const cleanProps = Object.fromEntries(
      Object.entries(properties).filter(([, v]) => v !== ""),
    )
    try {
      await createEntityMutation.mutateAsync({
        document_part_id: documentPartId,
        start_offset: selection.start,
        end_offset: selection.end,
        text: selection.text,
        label: label || null,
        type: type || null,
        properties: Object.keys(cleanProps).length ? cleanProps : null,
      })
      toast.success("Entity created.")
      onOpenChange(false)
      setLabel("")
      setType("")
      setProperties({})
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
          <div className="space-y-2">
            <SectionHeader>Properties (optional)</SectionHeader>
            {Object.entries(properties).map(([key, val]) => (
              <div key={key} className="flex items-center gap-1">
                <Input
                  value={key}
                  disabled
                  className="h-8 text-xs w-28 shrink-0"
                />
                <Input
                  value={val}
                  onChange={(e) =>
                    setProperties((prev) => ({ ...prev, [key]: e.target.value }))
                  }
                  className="h-8 text-xs flex-1"
                  placeholder="Value"
                />
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  onClick={() =>
                    setProperties((prev) => {
                      const next = { ...prev }
                      delete next[key]
                      return next
                    })
                  }
                  className="h-8 w-8 text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
            <div className="flex items-center gap-1">
              <Input
                value={newPropKey}
                onChange={(e) => setNewPropKey(e.target.value)}
                className="h-8 text-xs w-28"
                placeholder="Key"
              />
              <Input
                value={newPropVal}
                onChange={(e) => setNewPropVal(e.target.value)}
                className="h-8 text-xs flex-1"
                placeholder="Value"
              />
              <Button
                type="button"
                size="icon"
                variant="ghost"
                onClick={() => {
                  if (newPropKey.trim()) {
                    setProperties((prev) => ({
                      ...prev,
                      [newPropKey.trim()]: newPropVal,
                    }))
                    setNewPropKey("")
                    setNewPropVal("")
                  }
                }}
                disabled={!newPropKey.trim()}
                className="h-8 w-8"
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
