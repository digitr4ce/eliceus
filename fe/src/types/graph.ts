export type GraphNode = {
  id: string
  label: string
  text?: string
  properties: Record<string, unknown>
}

export type GraphEdge = {
  id: string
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

export type CypherQueryRequest = {
  query: string
  params?: Record<string, unknown>
}

export type CypherQueryResponse = {
  graph: GraphExport | null
  rows: unknown[]
}
