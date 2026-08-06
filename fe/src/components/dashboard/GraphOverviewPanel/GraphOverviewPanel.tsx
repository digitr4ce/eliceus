import { useMemo, useState } from "react"

import { SectionHeader } from "@/components/ui/section-header"
import { EmptyState } from "@/components/ui/empty-state"
import { Input } from "@/components/ui/input"
import { getEntityTypeColor, getEventTypeColor, getRelationTypeColor } from "@/lib/colors"
import type { GraphExport } from "@/types"

type GraphOverviewPanelProps = {
  graph: GraphExport | null
  relationTypeColors: Record<string, string> | null
}

type CountedType = {
  type: string
  count: number
  color: string
}

// TODO: Separate this in components and constants.

function countBy(
  entries: Array<[string, number]>,
  colorFor: (type: string) => string,
): CountedType[] {
  return entries.map(([type, count]) => ({ type, count, color: colorFor(type) }))
}

function countNodesByType(graph: GraphExport | null, label: string): Array<[string, number]> {
  const counts = new Map<string, number>()
  for (const n of graph?.nodes ?? []) {
    if (n.label !== label) continue
    const type = typeof n.properties?.type === "string" ? (n.properties.type as string) : "(no type)"
    counts.set(type, (counts.get(type) ?? 0) + 1)
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1])
}

function TypeRow({ color, label, count }: { color: string; label: string; count: number }) {
  return (
    <div className="flex items-center gap-2 text-xs">
      <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: color }} />
      <span className="flex-1 truncate text-muted-foreground" title={label}>{label}</span>
      <span className="font-medium text-foreground">{count}</span>
    </div>
  )
}

export function GraphOverviewPanel({ graph, relationTypeColors }: GraphOverviewPanelProps) {
  const [search, setSearch] = useState("")

  const entityTypes = useMemo(() => countBy(countNodesByType(graph, "Entity"), (t) => getEntityTypeColor(t, null)), [graph])
  const eventTypes = useMemo(() => countBy(countNodesByType(graph, "Event"), (t) => getEventTypeColor(t, null)), [graph])

  const relationTypes = useMemo(() => {
    const counts = new Map<string, number>()
    for (const e of graph?.edges ?? []) {
      counts.set(e.label, (counts.get(e.label) ?? 0) + 1)
    }
    return countBy(
      [...counts.entries()].sort((a, b) => b[1] - a[1]),
      (t) => getRelationTypeColor(t, relationTypeColors),
    )
  }, [graph, relationTypeColors])

  const query = search.trim().toLowerCase()
  const filterTypes = (types: CountedType[]) =>
    query ? types.filter((t) => t.type.toLowerCase().includes(query)) : types

  const filteredEntityTypes = filterTypes(entityTypes)
  const filteredEventTypes = filterTypes(eventTypes)
  const filteredRelationTypes = filterTypes(relationTypes)

  const hasData = entityTypes.length > 0 || eventTypes.length > 0 || relationTypes.length > 0
  const hasMatches = filteredEntityTypes.length > 0 || filteredEventTypes.length > 0 || filteredRelationTypes.length > 0

  return (
    <div className="flex min-h-0 flex-col">
      <SectionHeader>Graph Overview</SectionHeader>
      {hasData && (
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter types…"
          className="mt-2 h-7 text-xs"
        />
      )}
      {!hasData ? (
        <EmptyState className="mt-2">No data in the current graph.</EmptyState>
      ) : query && !hasMatches ? (
        <EmptyState className="mt-2">No types match “{search.trim()}”.</EmptyState>
      ) : (
        <div className="mt-2 space-y-3">
          {filteredEntityTypes.length > 0 && (
            <div>
              <SectionHeader>Entity types</SectionHeader>
              <div className="mt-1.5 space-y-1.5">
                {filteredEntityTypes.map((t) => (
                  <TypeRow key={t.type} color={t.color} label={t.type} count={t.count} />
                ))}
              </div>
            </div>
          )}

          {filteredEventTypes.length > 0 && (
            <div>
              <SectionHeader>Event types</SectionHeader>
              <div className="mt-1.5 space-y-1.5">
                {filteredEventTypes.map((t) => (
                  <TypeRow key={t.type} color={t.color} label={t.type} count={t.count} />
                ))}
              </div>
            </div>
          )}

          {filteredRelationTypes.length > 0 && (
            <div>
              <SectionHeader>Relationship types</SectionHeader>
              <div className="mt-1.5 space-y-1.5">
                {filteredRelationTypes.map((t) => (
                  <TypeRow key={t.type} color={t.color} label={t.type} count={t.count} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
