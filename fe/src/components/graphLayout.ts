import dagre from "dagre"
import { Position, type Edge, type Node } from "@xyflow/react"

const nodeWidth = 200
const nodeHeight = 50

export function getLayoutedElements(
  nodes: Node[],
  edges: Edge[],
  direction: "TB" | "LR" = "TB",
) {
  const dagreGraph = new dagre.graphlib.Graph()
  dagreGraph.setDefaultEdgeLabel(() => ({}))
  dagreGraph.setGraph({ rankdir: direction })

  const isHorizontal = direction === "LR"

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
