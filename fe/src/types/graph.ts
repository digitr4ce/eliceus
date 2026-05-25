export type GraphNode = {
  id: string
  label: string
  text?: string
  properties: Record<string, unknown>
}

export type GraphEdge = {
  id: number
  label: string
  start_id: string
  end_id: string
  properties: Record<string, unknown>
}

export type GraphExport = {
  nodes: GraphNode[]
  edges: GraphEdge[]
}

export type GraphNodeData = {
  id: string
  label: string
  text?: string
  properties?: Record<string, unknown>
  relation?: string | null
}
