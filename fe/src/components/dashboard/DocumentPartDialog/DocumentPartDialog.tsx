import { useEffect, useState } from "react"

import { toast } from "sonner"

import { AppError } from "@/api/errors"
import { useCreateDocumentPartMutation, useUpdateDocumentPartMutation } from "@/api/knowledge"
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
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import type { DocumentPart } from "@/types"
import { PART_DIALOG_TEXT } from "./constants"

type DocumentPartDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  documentId: number
  editingPart?: DocumentPart | null
  onPartCreated?: () => void
}

export function DocumentPartDialog({
  open,
  onOpenChange,
  documentId,
  editingPart,
  onPartCreated,
}: DocumentPartDialogProps) {
  const [body, setBody] = useState("")
  const createMutation = useCreateDocumentPartMutation()
  const updateMutation = useUpdateDocumentPartMutation()

  const isEdit = !!editingPart

  // TODO: Find a better way that does not require us to use eslint-disable
  /* eslint-disable react-hooks/set-state-in-effect */
  // Reset body when dialog opens or editing part changes
  useEffect(() => {
    if (open) {
      setBody(editingPart?.body ?? "")
    }
  }, [open, editingPart])
  /* eslint-enable react-hooks/set-state-in-effect */

  const resetForm = () => {
    setBody("")
  }

  const handleOpenChange = (open: boolean) => {
    if (!open) resetForm()
    onOpenChange(open)
  }

  const handleSubmit = async () => {
    if (!body) return
    try {
      if (isEdit && editingPart) {
        await updateMutation.mutateAsync({
          partId: editingPart.id,
          payload: { body },
        })
        toast.success(PART_DIALOG_TEXT.updateSuccess)
      } else {
        await createMutation.mutateAsync({
          documentId,
          payload: { body },
        })
        toast.success(PART_DIALOG_TEXT.createSuccess)
        onPartCreated?.()
      }
      resetForm()
      onOpenChange(false)
    } catch (error: unknown) {
      console.error(error)
      toast.error(isEdit ? PART_DIALOG_TEXT.updateError : PART_DIALOG_TEXT.createError, {
        description: AppError.fromUnknown(error).message,
      })
    }
  }

  const isPending = createMutation.isPending || updateMutation.isPending
  const canSubmit = !!body && !isPending

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {isEdit ? PART_DIALOG_TEXT.editTitle : PART_DIALOG_TEXT.createTitle}
          </DialogTitle>
          <DialogDescription>
            {isEdit ? PART_DIALOG_TEXT.editDescription : PART_DIALOG_TEXT.createDescription}
          </DialogDescription>
        </DialogHeader>

        <FormGrid>
          <FormField>
            <Label htmlFor="part-body">{PART_DIALOG_TEXT.bodyLabel}</Label>
            <Textarea
              id="part-body"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder={PART_DIALOG_TEXT.bodyPlaceholder}
              className="min-h-[200px]"
            />
          </FormField>
        </FormGrid>

        <DialogFooter>
          <Button variant="outline" onClick={() => handleOpenChange(false)}>
            {PART_DIALOG_TEXT.cancel}
          </Button>
          <Button onClick={handleSubmit} disabled={!canSubmit}>
            {isPending
              ? (isEdit ? PART_DIALOG_TEXT.saving : PART_DIALOG_TEXT.creating)
              : (isEdit ? PART_DIALOG_TEXT.save : PART_DIALOG_TEXT.create)}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
