import { useEffect, useState } from "react"
import {
  ReactFlow,
  useNodesState,
  useEdgesState,
  Controls,
  Background,
  MiniMap,
  Position,
  type Node,
  type Edge,
} from "@xyflow/react"
import "@xyflow/react/dist/style.css"
import dagre from "dagre"

import { API_URL } from "@/api/client"

const dagreGraph = new dagre.graphlib.Graph()
dagreGraph.setDefaultEdgeLabel(() => ({}))

const nodeWidth = 200
const nodeHeight = 50

const getLayoutedElements = (nodes: Node[], edges: Edge[], direction = "TB") => {
  const isHorizontal = direction === "LR"
  dagreGraph.setGraph({ rankdir: direction })

  nodes.forEach((node) => {
    dagreGraph.setNode(node.id, { width: nodeWidth, height: nodeHeight })
  })

  edges.forEach((edge) => {
    dagreGraph.setEdge(edge.source, edge.target)
  })

  dagre.layout(dagreGraph)

  const newNodes = nodes.map((node) => {
    const nodeWithPosition = dagreGraph.node(node.id)
    const newNode = { ...node }
    newNode.targetPosition = isHorizontal ? Position.Left : Position.Top
    newNode.sourcePosition = isHorizontal ? Position.Right : Position.Bottom

    // Shift dagre node position (anchor=center) to React Flow (anchor=top-left)
    newNode.position = {
      x: nodeWithPosition.x - nodeWidth / 2,
      y: nodeWithPosition.y - nodeHeight / 2,
    }

    return newNode
  })

  return { nodes: newNodes, edges }
}

export function GraphView() {
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([])
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function loadGraph() {
      try {
        const res = await fetch(`${API_URL}/graph`)
        if (!res.ok) throw new Error("Failed to fetch graph data")
        const data = await res.json()
        
        let initialNodes: Node[] = data.nodes.map((n: any) => {
          let color = "#fff"
          if (n.label === "Document") color = "#e0f2fe" // light blue
          if (n.label === "Entity") color = "#dcfce7" // light green
          if (n.label === "Event") color = "#fef08a" // light yellow

          return {
            id: String(n.id),
            data: { label: `${n.label} ${n.id}` },
            position: { x: 0, y: 0 },
            style: { 
              background: color, 
              border: "1px solid #94a3b8", 
              padding: "10px", 
              borderRadius: "8px", 
              fontSize: "12px",
              fontWeight: 500,
              color: "#0f172a",
              boxShadow: "0 1px 2px 0 rgb(0 0 0 / 0.05)"
            }
          }
        })

        let initialEdges: Edge[] = data.edges.map((e: any) => ({
          id: String(e.id),
          source: String(e.start_id),
          target: String(e.end_id),
          label: e.label,
          type: "smoothstep",
          animated: true,
          style: { stroke: "#64748b", strokeWidth: 1.5 },
          labelStyle: { fill: "#475569", fontWeight: 500, fontSize: 10 },
          labelBgStyle: { fill: "#f8fafc", fillOpacity: 0.8 }
        }))

        const layouted = getLayoutedElements(initialNodes, initialEdges, "LR")
        setNodes(layouted.nodes)
        setEdges(layouted.edges)
      } catch (err: any) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }
    loadGraph()
  }, [])

  if (loading) return <div className="flex h-[600px] w-full items-center justify-center rounded-lg border bg-white shadow-sm text-sm text-muted-foreground animate-pulse">Loading graph visualization...</div>
  if (error) return <div className="flex h-[600px] w-full items-center justify-center rounded-lg border bg-white shadow-sm text-sm text-red-500">Error: {error}</div>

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
        <Background gap={16} size={1} color="#cbd5e1" />
      </ReactFlow>
      <div className="absolute top-4 left-4 flex gap-2">
         <div className="flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 text-xs font-medium shadow-sm border border-slate-200">
           <div className="h-2 w-2 rounded-full bg-[#e0f2fe] border border-slate-400" /> Document
         </div>
         <div className="flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 text-xs font-medium shadow-sm border border-slate-200">
           <div className="h-2 w-2 rounded-full bg-[#dcfce7] border border-slate-400" /> Entity
         </div>
         <div className="flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 text-xs font-medium shadow-sm border border-slate-200">
           <div className="h-2 w-2 rounded-full bg-[#fef08a] border border-slate-400" /> Event
         </div>
      </div>
    </div>
  )
}
