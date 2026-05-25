import { Pencil } from "lucide-react"
import type { Link } from "@/types"
import { getRelationTypeColor } from "@/lib/colors"

type RelationCardProps = {
  link: Link
  relationTypeColors: Record<string, string> | null
  onEditLink?: (link: Link) => void
  onDeleteLink?: (link: Link) => void
}

export function RelationCard({ link, relationTypeColors, onEditLink, onDeleteLink }: RelationCardProps) {
  const relColor = relationTypeColors
    ? getRelationTypeColor(link.relation, relationTypeColors)
    : getRelationTypeColor(link.relation, null)

  return (
    <div className="group relative rounded-md border bg-card p-2 text-xs">
      <div className="flex items-center gap-1.5">
        <span className="font-medium">{link.from_label}</span>
        <span className="text-muted-foreground">→</span>
        <span className="font-medium">{link.to_label}</span>
      </div>
      <div className="mt-0.5 flex items-center justify-between">
        <span
          className="rounded px-1.5 py-0.5 font-mono text-[10px]"
          style={{ backgroundColor: `${relColor}25`, color: relColor }}
        >
          {link.relation}
        </span>
        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
          {onEditLink && (
            <button
              onClick={() => onEditLink(link)}
              className="text-muted-foreground hover:text-foreground transition-colors"
              title="Edit relation"
            >
              <Pencil className="h-3 w-3" />
            </button>
          )}
          {onDeleteLink && (
            <button
              onClick={() => onDeleteLink(link)}
              className="text-muted-foreground hover:text-destructive transition-colors"
              title="Delete relation"
            >
              ×
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
