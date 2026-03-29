import { useState } from "react"

import { useCreateLinkMutation } from "@/api/knowledge"
import { AppError } from "@/api/errors"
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

type LinkPanelProps = {
  onStatus: (status: string | null) => void
}

export function LinkPanel({ onStatus }: LinkPanelProps) {
  const [linkRelation, setLinkRelation] = useState("RELATED")
  const [linkFromId, setLinkFromId] = useState("")
  const [linkToId, setLinkToId] = useState("")
  const createLinkMutation = useCreateLinkMutation()

  return (
    <Card className="border-foreground/10">
      <CardHeader>
        <CardTitle>Create Link</CardTitle>
        <CardDescription>Link entities and events together in the graph.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid gap-2">
          <Label htmlFor="link-from">From entity ID</Label>
          <Input
            id="link-from"
            value={linkFromId}
            onChange={(event) => setLinkFromId(event.target.value)}
            placeholder="Entity ID"
          />
          <Label htmlFor="link-to">To entity ID</Label>
          <Input
            id="link-to"
            value={linkToId}
            onChange={(event) => setLinkToId(event.target.value)}
            placeholder="Entity ID"
          />
          <Label htmlFor="link-relation">Relation</Label>
          <Input
            id="link-relation"
            value={linkRelation}
            onChange={(event) => setLinkRelation(event.target.value)}
          />
        </div>
        <Button
          onClick={async () => {
            if (!linkFromId || !linkToId) return
            onStatus(null)
            try {
              await createLinkMutation.mutateAsync({
                from_type: "entity",
                from_id: Number.parseInt(linkFromId, 10),
                to_type: "entity",
                to_id: Number.parseInt(linkToId, 10),
                relation: linkRelation,
              })
              onStatus("Link created.")
            } catch (error: unknown) {
              onStatus(AppError.fromUnknown(error).message)
            }
          }}
          disabled={!linkFromId || !linkToId || createLinkMutation.isPending}
        >
          Save Link
        </Button>
      </CardContent>
    </Card>
  )
}
