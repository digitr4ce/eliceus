import { useCallback, useEffect, useMemo, useRef, useState } from "react"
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
  sky,
  slate,
} from "@radix-ui/colors"
import { Filter, X } from "lucide-react"

import { AppError } from "@/api/errors"
import { useGraphQuery, useCollectionsQuery, useCollectionDocumentsQuery } from "@/api/knowledge"
import { computeForceLayout, STRUCTURAL_EDGES } from "@/components/graphLayout"
import { ErrorBanner } from "@/components/ui/error-banner"
import { LegendBadge } from "@/components/ui/legend-badge"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { GraphDetailPanel } from "@/components/dashboard/GraphDetailPanel/GraphDetailPanel"
import { CypherQueryPanel } from "@/components/dashboard/CypherQueryPanel/CypherQueryPanel"
import { GraphOverviewPanel } from "@/components/dashboard/GraphOverviewPanel/GraphOverviewPanel"
import type { GraphEdge, GraphExport, GraphNode } from "@/types"
import type { Collection, Document } from "@/types"
import { getRelationTypeColor } from "@/lib/colors"
import { toast } from "sonner"

const FADE_OPACITY = 0.15

function getNodeBackground(label: GraphNode["label"]): string {
  if (label === "Document") return sky.sky3
  if (label === "Entity") return green.green3
  if (label === "Event") return amber.amber3
  return slate.slate1
}

function getNodeDisplayText(n: GraphNode): string {
  if (n.text) return n.text
  return `ID: ${n.id}`
}

type GraphViewProps = {
  selectedCollection: Collection | null
  selectedDocument: Document | null
  relationTypeColors: Record<string, string> | null
}

export function GraphView({ selectedCollection, selectedDocument, relationTypeColors }: GraphViewProps) {
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([])
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([])
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)
  const [showFilters, setShowFilters] = useState(false)
  const [filterCollectionId, setFilterCollectionId] = useState<number | null>(null)
  const [filterDocumentId, setFilterDocumentId] = useState<number | null>(null)
  const [layoutVersion, setLayoutVersion] = useState(0)
  const [cypherGraph, setCypherGraph] = useState<GraphExport | null>(null)
  const previousError = useRef<string | null>(null)

  const collectionsQuery = useCollectionsQuery()
  const collections = collectionsQuery.data ?? []
  const filterDocumentsQuery = useCollectionDocumentsQuery(filterCollectionId)
  const filterDocuments = filterDocumentsQuery.data ?? []

  const activeFilterCollectionId = filterCollectionId ?? selectedCollection?.id ?? null
  const activeFilterDocumentId = filterDocumentId ?? selectedDocument?.id ?? null

  const graphQuery = useGraphQuery({
    collection_id: activeFilterCollectionId,
    document_id: activeFilterDocumentId,
  })

  const errorMessage = useMemo(
    () => graphQuery.error ? AppError.fromUnknown(graphQuery.error).message : null,
    [graphQuery.error],
  )

  useEffect(() => {
    if (errorMessage && errorMessage !== previousError.current) {
      toast.error("Failed to load graph", { description: errorMessage })
    }
    previousError.current = errorMessage
  }, [errorMessage])

  // TODO: Find a proper fix for this
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (filterCollectionId !== null) {
      setFilterDocumentId(null)
    }
  }, [filterCollectionId])

  useEffect(() => {
    const data: GraphExport | null | undefined = cypherGraph ?? graphQuery.data
    if (!data) return

    const initialNodes: Node[] = data.nodes.map((n: GraphNode) => {
      const displayText = getNodeDisplayText(n)
      return {
        id: String(n.id),
        data: { label: `#${String(n.id).replace(/^\w+-/, "")} ${displayText}`, rawNode: n },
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

    const edgeIdCounts = new Map<string, number>()
    const initialEdges: Edge[] = data.edges.map((e: GraphEdge) => {
      const isStructural = STRUCTURAL_EDGES.has(e.label)
      const edgeColor = isStructural
        ? slate.slate8
        : getRelationTypeColor(e.label, relationTypeColors)
      const baseId = `${e.start_id}->${e.end_id}:${e.label}`
      const occurrence = edgeIdCounts.get(baseId) ?? 0
      edgeIdCounts.set(baseId, occurrence + 1)
      return {
        id: occurrence === 0 ? baseId : `${baseId}#${occurrence}`,
        source: e.start_id,
        target: e.end_id,
        // TODO: Why would we not show structural labels? Too much noise? Need to figure out how to display everything.
        label: isStructural ? "" : e.label,
        type: "smoothstep",
        style: {
          stroke: edgeColor,
          strokeWidth: isStructural ? 1 : 2,
        },
        labelStyle: { fill: edgeColor, fontWeight: 600, fontSize: 10 },
        labelBgStyle: { fill: slate.slate1, fillOpacity: 0.9 },
      }
    })

    const layouted = computeForceLayout(initialNodes, initialEdges)
    setNodes(layouted.nodes)
    setEdges(layouted.edges)
    setSelectedNodeId(null)
  }, [graphQuery.data, cypherGraph, setEdges, setNodes, relationTypeColors, layoutVersion])
  /* eslint-enable react-hooks/set-state-in-effect */

  const connectedNodeIds = useMemo(() => {
    if (!selectedNodeId) return null
    const ids = new Set<string>()
    ids.add(selectedNodeId)
    for (const edge of edges) {
      if (edge.source === selectedNodeId) ids.add(edge.target)
      if (edge.target === selectedNodeId) ids.add(edge.source)
    }
    return ids
  }, [selectedNodeId, edges])

  const handleNodeClick = useCallback((_evt: React.MouseEvent, node: Node) => {
    setSelectedNodeId((prev) => (prev === node.id ? null : node.id))
  }, [])

  const handlePaneClick = useCallback(() => {
    setSelectedNodeId(null)
  }, [])

  const styledNodes = useMemo(() => {
    if (!connectedNodeIds) return nodes
    return nodes.map((n) => ({
      ...n,
      style: {
        ...n.style,
        opacity: connectedNodeIds.has(n.id) ? 1 : FADE_OPACITY,
      },
    }))
  }, [nodes, connectedNodeIds])

  // TODO: What exactly is this helpful for?
  const styledEdges = useMemo(() => {
    if (!connectedNodeIds) return edges
    return edges.map((e) => {
      const isConnected = connectedNodeIds.has(e.source) && connectedNodeIds.has(e.target)
      const opacity = isConnected ? 1 : FADE_OPACITY
      return {
        ...e,
        style: { ...e.style, opacity },
        labelStyle: { ...e.labelStyle, opacity },
        labelBgStyle: { ...e.labelBgStyle, opacity },
      }
    })
  }, [edges, connectedNodeIds])

  const selectedNodeData = useMemo(() => {
    if (!selectedNodeId) return null
    const node = nodes.find((n) => n.id === selectedNodeId)
    if (!node) return null
    const raw = node.data.rawNode as GraphNode | undefined
    return {
      id: node.id,
      label: raw?.label ?? String(node.data.label),
      text: raw?.text,
      properties: raw?.properties,
    }
  }, [selectedNodeId, nodes])

  const connectedNodesList = useMemo(() => {
    if (!connectedNodeIds || !selectedNodeId) return []
    return nodes
      .filter((n) => connectedNodeIds.has(n.id) && n.id !== selectedNodeId)
      .map((n) => {
        const raw = n.data.rawNode as GraphNode | undefined
        // TODO: Why are we finding the edges like this? We are doing a lot of weird finds.
        const connectingEdge = edges.find(
          (e) => (e.source === selectedNodeId && e.target === n.id) || (e.source === n.id && e.target === selectedNodeId)
        )
        return {
          id: n.id,
          label: raw?.label ?? String(n.data.label),
          text: raw?.text,
          properties: raw?.properties,
          relation: typeof connectingEdge?.label === "string" ? connectingEdge.label : null,
        }
      })
  }, [nodes, edges, connectedNodeIds, selectedNodeId])

  const handleDetailNodeClick = useCallback((nodeId: string) => {
    setSelectedNodeId(nodeId)
  }, [])

  const hasActiveFilter = activeFilterCollectionId !== null || activeFilterDocumentId !== null

  if (graphQuery.isPending) return <div className="flex h-[600px] w-full items-center justify-center rounded-lg border bg-white shadow-sm text-sm text-muted-foreground animate-pulse">Loading graph visualization...</div>
  if (errorMessage) return <div className="flex h-[600px] w-full items-center justify-center rounded-lg border bg-white shadow-sm"><ErrorBanner message={errorMessage} /></div>

  return (
    <div className="relative flex h-full w-full">
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="relative min-h-0 flex-1 overflow-hidden rounded-xl border border-foreground/10 bg-white shadow-md">
          <ReactFlow
            nodes={styledNodes}
            edges={styledEdges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onNodeClick={handleNodeClick}
            onPaneClick={handlePaneClick}
            fitView
            minZoom={0.2}
            nodesConnectable={false}
            onlyRenderVisibleElements
            className="h-full w-full bg-slate-50/50"
          >
            <Controls showInteractive={false} />
            <MiniMap zoomable pannable nodeColor={(n) => n.style?.background as string} />
            <Background gap={16} size={1} color={slate.slate7} />
          </ReactFlow>

          {cypherGraph && (
            <div className="absolute top-4 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-md border bg-white px-3 py-1.5 shadow-sm">
              <span className="text-xs text-muted-foreground">
                Cypher results · {cypherGraph.nodes.length} nodes · {cypherGraph.edges.length} edges
              </span>
              <Button
                variant="outline"
                size="xs"
                onClick={() => setCypherGraph(null)}
              >
                <X className="mr-1 h-3 w-3" />
                Back to graph
              </Button>
            </div>
          )}

          <div className="absolute top-4 left-4 flex flex-col gap-2">
            <div className="flex gap-2">
              <LegendBadge dotColor={sky.sky3} dotBorderColor={sky.sky9}>Document</LegendBadge>
              <LegendBadge dotColor={green.green3} dotBorderColor={green.green9}>Entity</LegendBadge>
              <LegendBadge dotColor={amber.amber3} dotBorderColor={amber.amber9}>Event</LegendBadge>
            </div>

            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="sm"
                className="h-7 text-xs"
                onClick={() => setLayoutVersion((v) => v + 1)}
              >
                Re-layout
              </Button>
              <Button
                variant={showFilters ? "default" : "outline"}
                size="sm"
                className="h-7 text-xs"
                onClick={() => setShowFilters((v) => !v)}
              >
                <Filter className="mr-1 h-3 w-3" />
                Filter
              </Button>
              {hasActiveFilter && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs"
                  onClick={() => {
                    setFilterCollectionId(null)
                    setFilterDocumentId(null)
                  }}
                >
                  <X className="mr-1 h-3 w-3" />
                  Clear
                </Button>
              )}
            </div>

            {showFilters && (
              <div className="flex flex-col gap-1.5 rounded-md border bg-white p-2 shadow-sm">
                <Select
                  value={filterCollectionId != null ? String(filterCollectionId) : "all"}
                  onValueChange={(v) => setFilterCollectionId(v === "all" ? null : Number(v))}
                >
                  <SelectTrigger className="h-7 text-xs">
                    <SelectValue placeholder="Filter by collection" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All collections</SelectItem>
                    {collections.map((c) => (
                      <SelectItem key={c.id} value={String(c.id)}>{c.title}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {filterCollectionId !== null && (
                  <Select
                    value={filterDocumentId != null ? String(filterDocumentId) : "all"}
                    onValueChange={(v) => setFilterDocumentId(v === "all" ? null : Number(v))}
                  >
                    <SelectTrigger className="h-7 text-xs">
                      <SelectValue placeholder="Filter by document" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All documents</SelectItem>
                      {filterDocuments.map((d) => (
                        <SelectItem key={d.id} value={String(d.id)}>{d.title ?? `Document ${d.id}`}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
            )}
          </div>

          {selectedNodeId && (
            <div className="absolute bottom-4 left-4">
              <Button
                variant="outline"
                size="sm"
                className="h-7 text-xs"
                onClick={() => setSelectedNodeId(null)}
              >
                <X className="mr-1 h-3 w-3" />
                Clear selection
              </Button>
            </div>
          )}
        </div>
      </div>

      <div className="flex h-full w-[600px] shrink-0 flex-col overflow-hidden border-l bg-white">
        <div className="flex min-h-0 flex-1 flex-col">
          <CypherQueryPanel onGraphResult={setCypherGraph} />
        </div>

        <div className="max-h-[45%] min-h-0 shrink-0 overflow-y-auto border-t px-4 py-3">
          <GraphOverviewPanel
            graph={cypherGraph ?? graphQuery.data ?? null}
            relationTypeColors={relationTypeColors}
          />
        </div>
      </div>

      {selectedNodeId && (
        <div className="absolute inset-y-0 right-0 z-20">
          <GraphDetailPanel
            node={selectedNodeData}
            connectedNodes={connectedNodesList}
            relationTypeColors={relationTypeColors}
            onClose={() => setSelectedNodeId(null)}
            onNodeClick={handleDetailNodeClick}
          />
        </div>
      )}
    </div>
  )
}
