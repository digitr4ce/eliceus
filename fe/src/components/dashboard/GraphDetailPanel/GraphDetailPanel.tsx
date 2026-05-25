import { X, FileText, Trash2, Pencil } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { SectionHeader } from "@/components/ui/section-header"
import { twMerge } from "tailwind-merge"
import { slate } from "@radix-ui/colors"
import type { GraphNodeData } from "@/types"
import { getRelationTypeColor } from "@/lib/colors"
import { NODE_TYPE_CONFIG } from "./constants"

type GraphDetailPanelProps = {
  node: GraphNodeData | null
  connectedNodes: GraphNodeData[]
  relationTypeColors: Record<string, string> | null
  onClose: () => void
  onNodeClick: (nodeId: string) => void
  onDeleteNode?: (nodeId: string, nodeLabel: string) => void
  onEditNode?: (nodeId: string, nodeLabel: string) => void
}

export function GraphDetailPanel({
  node,
  connectedNodes,
  relationTypeColors,
  onClose,
  onNodeClick,
  onDeleteNode,
  onEditNode,
}: GraphDetailPanelProps) {
  if (!node) return null

  const config = NODE_TYPE_CONFIG[node.label as keyof typeof NODE_TYPE_CONFIG] ?? {
    icon: FileText,
    bg: slate.slate3,
    border: slate.slate9,
    badgeVariant: "secondary" as const,
  }
  const NodeIcon = config.icon

  const displayText = node.text || `ID: ${node.id}`
  const properties = (node.properties as Record<string, unknown> | null) ?? {}
  const nonEmptyProps = Object.entries(properties).filter(
    ([, v]) => v !== null && v !== undefined && v !== "",
  )

  // TODO: Extract divs with common classes
  return (
    <div className="flex h-full w-80 shrink-0 flex-col border-l bg-white overflow-hidden">
      <div className="flex shrink-0 items-center justify-between border-b px-4 py-3">
        <SectionHeader>Node Details</SectionHeader>
        <Button variant="ghost" size="icon-xs" onClick={onClose} title="Close panel">
          <X className="h-4 w-4" />
        </Button>
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 py-3">
        <div className="flex items-center gap-2">
          <Badge
            variant={config.badgeVariant}
            className={twMerge("flex items-center gap-1.5", `border ${config.border}`)}
            style={{ background: config.bg }}
          >
            <NodeIcon className="h-3 w-3" />
            {node.label}
          </Badge>
        </div>

        <div className="mt-3">
          <p className="text-sm font-medium">{displayText}</p>
        </div>

        {node.label !== "Document" && properties.type != null && (
          <div className="mt-2">
            <Badge variant="outline" className="text-xs">
              {String(properties.type)}
            </Badge>
          </div>
        )}

        {nonEmptyProps.length > 0 && (
          <>
            <Separator className="my-3" />
            <SectionHeader>Properties</SectionHeader>
            <div className="mt-2 space-y-1.5">
              {nonEmptyProps.map(([key, value]) => (
                <div key={key} className="flex justify-between text-xs">
                  <span className="text-muted-foreground">{key}</span>
                  <span className="font-mono max-w-[160px] truncate" title={String(value)}>
                    {typeof value === "object" ? JSON.stringify(value) : String(value)}
                  </span>
                </div>
              ))}
            </div>
          </>
        )}

        <Separator className="my-3" />
        <SectionHeader>Actions</SectionHeader>
        <div className="mt-2 flex gap-2">
          {onEditNode && (
            <Button
              variant="outline"
              size="sm"
              className="flex-1 text-xs"
              onClick={() => onEditNode(node.id, node.label)}
            >
              <Pencil className="mr-1 h-3 w-3" />
              Edit
            </Button>
          )}
          {onDeleteNode && (
            <Button
              variant="outline"
              size="sm"
              className="flex-1 text-xs text-destructive hover:text-destructive"
              onClick={() => onDeleteNode(node.id, node.label)}
            >
              <Trash2 className="mr-1 h-3 w-3" />
              Delete
            </Button>
          )}
        </div>

        {connectedNodes.length > 0 && (
          <>
            <Separator className="my-3" />
            <SectionHeader>Connected ({connectedNodes.length})</SectionHeader>
            <div className="mt-2 space-y-1.5">
              {connectedNodes.map((cn) => {
                const cnConfig = NODE_TYPE_CONFIG[cn.label as keyof typeof NODE_TYPE_CONFIG] ?? {
                  icon: FileText,
                  bg: slate.slate3,
                  border: slate.slate9,
                }
                const CnIcon = cnConfig.icon
                return (
                    <button
                      key={cn.id}
                      type="button"
                      className="flex w-full items-center gap-2 rounded-md border px-2 py-1.5 text-left text-xs hover:bg-muted transition-colors"
                      onClick={() => onNodeClick(cn.id)}
                    >
                      <CnIcon className="h-3 w-3 shrink-0 text-muted-foreground" />
                      <span className="flex-1 truncate">{cn.text || `ID: ${cn.id}`}</span>
                      <div className="flex items-center gap-1 shrink-0">
                        {cn.relation && (
                          <span
                            className="font-mono text-[10px]"
                            style={{ color: getRelationTypeColor(cn.relation, relationTypeColors) }}
                          >
                            {cn.relation}
                          </span>
                        )}
                        <Badge variant="outline" className="text-[10px]">
                          {cn.label}
                        </Badge>
                      </div>
                    </button>
                )
              })}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
