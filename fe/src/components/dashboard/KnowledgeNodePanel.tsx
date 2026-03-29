import { useState } from "react"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type {
  CreateKnowledgeNodeFromSpanPayload,
  KnowledgeNode,
} from "@/types"
import { AppError } from "@/api/errors"
import type { TextSelection } from "@/hooks/useSelection"

type KnowledgeNodePanelProps<TNode extends KnowledgeNode> = {
  title: string
  description: string
  listTitle: string
  emptyState: string
  typePlaceholder: string
  documentId: number | null
  selection: TextSelection | null
  items: TNode[]
  createNode: (payload: CreateKnowledgeNodeFromSpanPayload) => Promise<TNode>
  isSubmitting?: boolean
  onCreated: (node: TNode) => Promise<void>
  onStatus: (status: string | null) => void
}

export function KnowledgeNodePanel<TNode extends KnowledgeNode>({
  title,
  description,
  listTitle,
  emptyState,
  typePlaceholder,
  documentId,
  selection,
  items,
  createNode,
  isSubmitting = false,
  onCreated,
  onStatus,
}: KnowledgeNodePanelProps<TNode>) {
  const [label, setLabel] = useState("")
  const [type, setType] = useState("")

  const itemName = title.replace("Create ", "")

  return (
    <Card className="border-foreground/10">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <Label htmlFor={`${listTitle}-label`}>Label (optional)</Label>
        <Input
          id={`${listTitle}-label`}
          value={label}
          onChange={(event) => setLabel(event.target.value)}
          placeholder="Auto uses selection text"
        />
        <Label htmlFor={`${listTitle}-type`}>Type</Label>
        <Input
          id={`${listTitle}-type`}
          value={type}
          onChange={(event) => setType(event.target.value)}
          placeholder={typePlaceholder}
        />
        <Button
          onClick={async () => {
            if (!documentId || !selection) return
            onStatus(null)
            try {
              const created = await createNode({
                document_id: documentId,
                start_offset: selection.start,
                end_offset: selection.end,
                text: selection.text,
                label: label || null,
                type: type || null,
              })
              await onCreated(created)
              onStatus(`${itemName} created.`)
            } catch (error: unknown) {
              onStatus(AppError.fromUnknown(error).message)
            }
          }}
          disabled={!documentId || !selection?.text || isSubmitting}
        >
          Save {itemName}
        </Button>

        <div className="space-y-2 pt-2">
          <p className="text-sm font-medium">{listTitle}</p>
          {items.length === 0 && (
            <p className="text-sm text-muted-foreground">{emptyState}</p>
          )}
          {items.slice(0, 8).map((item) => (
            <div
              key={item.id}
              className="rounded-md border border-foreground/10 bg-white/70 p-3 text-xs shadow-sm"
            >
              <div className="font-medium">
                #{item.id} {item.label}
              </div>
              <div className="text-muted-foreground">{item.type || "Unspecified"}</div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
