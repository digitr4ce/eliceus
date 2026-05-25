export const DEFAULT_ENTITY_TYPE_COLORS: Record<string, string> = {
  Person: "#3b82f6",
  Organization: "#8b5cf6",
  Location: "#22c55e",
  Date: "#f59e0b",
  Concept: "#ec4899",
}

export const DEFAULT_EVENT_TYPE_COLORS: Record<string, string> = {
  Action: "#6366f1",
  Interaction: "#14b8a6",
  Change: "#f97316",
}

export const DEFAULT_RELATION_TYPE_COLORS: Record<string, string> = {
  RELATED: "#a855f7",
  PART_OF: "#06b6d4",
  LOCATED_IN: "#84cc16",
  CAUSED_BY: "#ef4444",
  WORKS_AT: "#f59e0b",
}

const COLOR_PALETTE = [
  "#3b82f6", "#8b5cf6", "#22c55e", "#f59e0b", "#ec4899",
  "#6366f1", "#14b8a6", "#f97316", "#ef4444", "#06b6d4",
  "#84cc16", "#a855f7", "#e11d48", "#0891b2", "#d97706",
  "#7c3aed", "#059669", "#dc2626", "#2563eb", "#ca8a04",
  "#16a34a", "#db2777", "#9333ea", "#0d9488", "#ea580c",
]

export function generateColorForType(type: string): string {
  let hash = 0
  for (let i = 0; i < type.length; i++) {
    hash = type.charCodeAt(i) + ((hash << 5) - hash)
  }
  return COLOR_PALETTE[Math.abs(hash) % COLOR_PALETTE.length]
}

export function getEntityTypeColor(
  type: string | null,
  colors: Record<string, string> | null,
): string {
  if (type) {
    if (colors && type in colors) {
      return colors[type]
    }
    if (type in DEFAULT_ENTITY_TYPE_COLORS) {
      return DEFAULT_ENTITY_TYPE_COLORS[type]
    }
    return generateColorForType(type)
  }

  return "#94a3b8"
}

export function getEventTypeColor(
  type: string | null,
  colors: Record<string, string> | null,
): string {
  if (type) {
    if (colors && type in colors) {
      return colors[type]
    }
    if (type in DEFAULT_EVENT_TYPE_COLORS) {
      return DEFAULT_EVENT_TYPE_COLORS[type]
    }
    return generateColorForType(type)
  }

  return "#64748b"
}

export function resolveTypeColor(
  type: string | null,
  colors: Record<string, string> | null,
  defaults: Record<string, string>,
): string {
  if (type) {
    if (colors && type in colors) return colors[type]
    if (type in defaults) return defaults[type]
    return generateColorForType(type)
  }

  return "#94a3b8"
}

export function getRelationTypeColor(
  relation: string | null,
  colors: Record<string, string> | null,
): string {
  if (relation) {
    if (colors && relation in colors) return colors[relation]
    if (relation in DEFAULT_RELATION_TYPE_COLORS) return DEFAULT_RELATION_TYPE_COLORS[relation]
    return generateColorForType(relation)
  }
  return "#94a3b8"
}