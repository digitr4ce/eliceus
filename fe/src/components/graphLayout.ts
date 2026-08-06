import {
  forceCenter,
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  type SimulationLinkDatum,
  type SimulationNodeDatum,
} from "d3-force"
import type { Edge, Node } from "@xyflow/react"

// TODO: Extract these constants. Also, why do we keep this as a constant? What about when we will autogenerate these?
export const STRUCTURAL_EDGES = new Set([
  "BELONGS_TO", "MENTIONS", "OCCURS_IN", "HAS_SPAN", "INVOLVES",
  "ALIAS_OF", "EVENT_HAS_SPAN",
])

const NODE_HEIGHT = 50
const TICKS = 300
const LINK_GAP = 70
const STRUCTURAL_GAP = 110

type SimNode = SimulationNodeDatum & {
  id: string
  width: number
  height: number
}

type SimLink = SimulationLinkDatum<SimNode> & {
  source: string
  target: string
  structural: boolean
}

function estimateNodeSize(label: string): { width: number; height: number } {
  const width = Math.min(260, Math.max(90, label.length * 7 + 32))
  return { width, height: NODE_HEIGHT }
}

function seedPositions(nodes: SimNode[]): void {
  const spacing = Math.sqrt(5000 / Math.max(1, nodes.length))
  const goldenAngle = Math.PI * (3 - Math.sqrt(5))
  nodes.forEach((node, i) => {
    const radius = spacing * Math.sqrt(i + 1)
    const angle = i * goldenAngle
    node.x = radius * Math.cos(angle)
    node.y = radius * Math.sin(angle)
  })
}

export function computeForceLayout(
  nodes: Node[],
  edges: Edge[],
): { nodes: Node[]; edges: Edge[] } {
  const simNodes: SimNode[] = nodes.map((node) => {
    const label = typeof node.data.label === "string" ? node.data.label : node.id
    const { width, height } = estimateNodeSize(label)
    return { id: node.id, width, height }
  })

  const nodeIds = new Set(simNodes.map((n) => n.id))
  const simLinks: SimLink[] = edges.flatMap((edge) => {
    if (!nodeIds.has(edge.source) || !nodeIds.has(edge.target)) return []
    const label = typeof edge.label === "string" ? edge.label : ""
    return [{
      source: edge.source,
      target: edge.target,
      structural: STRUCTURAL_EDGES.has(label),
    }]
  })

  seedPositions(simNodes)

  const simulation = forceSimulation(simNodes)
    .force(
      "link",
      forceLink<SimNode, SimLink>(simLinks)
        .id((d) => d.id)
        .distance((l) => {
          const src = l.source as SimNode
          const tgt = l.target as SimNode
          return Math.max(src.width, tgt.width) / 2 + (l.structural ? STRUCTURAL_GAP : LINK_GAP)
        })
        .strength((l) => (l.structural ? 0.3 : 0.7)),
    )
    .force("charge", forceManyBody<SimNode>().strength(-300))
    .force(
      "collide",
      forceCollide<SimNode>().radius((d) => Math.hypot(d.width, d.height) / 2 + 25),
    )
    .force("center", forceCenter(0, 0))
    .stop()

  for (let i = 0; i < TICKS; i++) {
    simulation.tick()
  }

  const layoutedNodes = nodes.map((node, i) => {
    const sim = simNodes[i]
    return {
      ...node,
      width: sim.width,
      height: sim.height,
      position: {
        x: sim.x! - sim.width / 2,
        y: sim.y! - sim.height / 2,
      },
    }
  })

  return { nodes: layoutedNodes, edges }
}
