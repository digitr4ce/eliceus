import { useState } from "react"

import { Link2, Unlink2 } from "lucide-react"

import type { Entity } from "@/types"
import { useEntityAliasesQuery } from "@/api/knowledge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { SectionHeader } from "@/components/ui/section-header"
import { SectionDivider } from "@/components/ui/section-divider"

type AliasSectionProps = {
  entityId: number
  entities: Entity[]
  onCreateAlias: (mainEntityId: number) => void
  onDeleteAlias: () => void
}

export function AliasSection({ entityId, entities, onCreateAlias, onDeleteAlias }: AliasSectionProps) {
  const aliasesQuery = useEntityAliasesQuery(entityId)
  const [pickerOpen, setPickerOpen] = useState(false)

  const main = aliasesQuery.data?.main ?? null
  const nicknames = aliasesQuery.data?.nicknames ?? []

  if (aliasesQuery.isLoading) {
    return <div className="text-xs text-muted-foreground">Loading aliases…</div>
  }

  const otherEntities = entities.filter((e) => e.id !== entityId)

  return (
    <SectionDivider>
      <SectionHeader>
        Coreferences
      </SectionHeader>

      {main && (
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground">
            Refers to: <span className="font-medium text-foreground">{main.label}</span>
            {main.type && <span className="text-muted-foreground/70"> ({main.type})</span>}
          </span>
          <button
            className="text-muted-foreground hover:text-destructive transition-colors"
            title="Unlink alias"
            onClick={onDeleteAlias}
          >
            <Unlink2 className="h-3 w-3" />
          </button>
        </div>
      )}

      {nicknames.length > 0 && (
        <div className="text-xs">
          <span className="text-muted-foreground">Aliases: </span>
          <span className="font-medium text-foreground">
            {nicknames.map((n) => n.label).join(", ")}
          </span>
        </div>
      )}

      {!main && otherEntities.length > 0 && (
        <div className="flex items-center gap-1.5">
          <Link2 className="h-3 w-3 text-muted-foreground shrink-0" />
          <Select
            open={pickerOpen}
            onOpenChange={setPickerOpen}
            onValueChange={(value) => {
              onCreateAlias(Number(value))
              setPickerOpen(false)
            }}
          >
            <SelectTrigger size="sm" className="h-6 text-[10px] px-2">
              <SelectValue placeholder="Make alias of…" />
            </SelectTrigger>
            <SelectContent>
              {otherEntities.map((e) => (
                <SelectItem key={e.id} value={String(e.id)}>
                  {e.label}{e.type ? ` (${e.type})` : ""} [#{e.id}]
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {!main && otherEntities.length === 0 && (
        <div className="text-[10px] text-muted-foreground/50">
          Create another entity first to link aliases
        </div>
      )}
    </SectionDivider>
  )
}
