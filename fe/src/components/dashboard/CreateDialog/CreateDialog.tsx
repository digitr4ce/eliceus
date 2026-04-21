import { useState } from "react"

import { toast } from "sonner"

import { AppError } from "@/api/errors"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { CREATE_DIALOG_TEXT } from "./constants"

type CreateDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  titleLabel: string
  placeholder: string
  isPending: boolean
  onCreate: (title: string) => Promise<void>
  onSuccess: () => void
}

export function CreateDialog({
  open,
  onOpenChange,
  title,
  titleLabel,
  placeholder,
  isPending,
  onCreate,
  onSuccess,
}: CreateDialogProps) {
  const [input, setInput] = useState("")

  const handleOpenChange = (open: boolean) => {
    if (!open) setInput("")
    onOpenChange(open)
  }

  const handleSubmit = async () => {
    try {
      await onCreate(input.trim())
      setInput("")
      onOpenChange(false)
      onSuccess()
    } catch (error: unknown) {
      toast.error(CREATE_DIALOG_TEXT.error, {
        description: AppError.fromUnknown(error).message,
      })
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="create-title-input">{titleLabel}</Label>
            <Input
              id="create-title-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={placeholder}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSubmit()
              }}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => handleOpenChange(false)}>
            {CREATE_DIALOG_TEXT.cancel}
          </Button>
          <Button onClick={handleSubmit} disabled={isPending}>
            {isPending ? CREATE_DIALOG_TEXT.creating : CREATE_DIALOG_TEXT.create}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
