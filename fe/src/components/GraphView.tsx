import { useEffect, useState } from "react"
import {
  ReactFlow,
  useNodesState,
  useEdgesState,
  Controls,
  Background,
  MiniMap,
  type Node,
  type Edge,
} from "@xyflow/react"
import "@xyflow/react/dist/style.css"
import {
  amber,
  green,
  red,
  sky,
  slate,
} from "@radix-ui/colors"

import { AppError } from "@/api/errors"
import { useGraphQuery } from "@/api/knowledge"
import { getLayoutedElements } from "@/components/graphLayout"
import type { GraphEdge, GraphExport, GraphNode } from "@/types"

function getNodeBackground(label: GraphNode["label"]): string {
  if (label === "Document") return sky.sky3
  if (label === "Entity") return green.green3
  if (label === "Event") return amber.amber3
  return slate.slate1
}

export function GraphView() {
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([])
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([])
  const [error, setError] = useState<string | null>(null)
  const graphQuery = useGraphQuery()

  useEffect(() => {
    if (!graphQuery.data) return

    const data: GraphExport = graphQuery.data
    const initialNodes: Node[] = data.nodes.map((n: GraphNode) => {
      return {
        id: String(n.id),
        data: { label: `${n.label} ${n.id}` },
        position: { x: 0, y: 0 },
        style: {
          background: getNodeBackground(n.label),
          border: `1px solid ${slate.slate8}`,
          padding: "10px",
          borderRadius: "8px",
          fontSize: "12px",
          fontWeight: 500,
          color: slate.slate12,
          boxShadow: "0 1px 2px 0 rgb(0 0 0 / 0.05)",
        },
      }
    })

    const initialEdges: Edge[] = data.edges.map((e: GraphEdge) => ({
      id: String(e.id),
      source: String(e.start_id),
      target: String(e.end_id),
      label: e.label,
      type: "smoothstep",
      animated: true,
      style: { stroke: slate.slate9, strokeWidth: 1.5 },
      labelStyle: { fill: slate.slate11, fontWeight: 500, fontSize: 10 },
      labelBgStyle: { fill: slate.slate1, fillOpacity: 0.8 },
    }))

    const layouted = getLayoutedElements(initialNodes, initialEdges, "LR")
    setNodes(layouted.nodes)
    setEdges(layouted.edges)
  }, [graphQuery.data, setEdges, setNodes])

  useEffect(() => {
    if (!graphQuery.error) {
      setError(null)
      return
    }
    setError(AppError.fromUnknown(graphQuery.error).message)
  }, [graphQuery.error])

  if (graphQuery.isPending) return <div className="flex h-[600px] w-full items-center justify-center rounded-lg border bg-white shadow-sm text-sm text-muted-foreground animate-pulse">Loading graph visualization...</div>
  if (error) return <div className="flex h-[600px] w-full items-center justify-center rounded-lg border bg-white shadow-sm text-sm" style={{ color: red.red9 }}>Error: {error}</div>

  return (
    <div className="h-[650px] w-full rounded-xl border border-foreground/10 bg-white shadow-md overflow-hidden relative">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        fitView
        minZoom={0.2}
        className="bg-slate-50/50"
      >
        <Controls showInteractive={false} />
        <MiniMap zoomable pannable nodeColor={(n) => n.style?.background as string} />
        <Background gap={16} size={1} color={slate.slate7} />
      </ReactFlow>
      <div className="absolute top-4 left-4 flex gap-2">
         <div className="flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium shadow-sm border" style={{ background: slate.slate1, borderColor: slate.slate5, color: slate.slate12 }}>
           <div className="h-2 w-2 rounded-full border" style={{ background: sky.sky3, borderColor: sky.sky9 }} /> Document
         </div>
         <div className="flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium shadow-sm border" style={{ background: slate.slate1, borderColor: slate.slate5, color: slate.slate12 }}>
           <div className="h-2 w-2 rounded-full border" style={{ background: green.green3, borderColor: green.green9 }} /> Entity
         </div>
         <div className="flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium shadow-sm border" style={{ background: slate.slate1, borderColor: slate.slate5, color: slate.slate12 }}>
           <div className="h-2 w-2 rounded-full border" style={{ background: amber.amber3, borderColor: amber.amber9 }} /> Event
         </div>
      </div>
    </div>
  )
}
