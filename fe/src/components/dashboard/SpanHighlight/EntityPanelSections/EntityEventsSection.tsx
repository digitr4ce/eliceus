import { useEntityEventsQuery } from "@/api/knowledge"
import { SectionHeader } from "@/components/ui/section-header"
import { SectionDivider } from "@/components/ui/section-divider"

type EntityEventsSectionProps = {
  entityId: number
}

export function EntityEventsSection({ entityId }: EntityEventsSectionProps) {
  const eventsQuery = useEntityEventsQuery(entityId)

  if (eventsQuery.isLoading) {
    return <div className="pt-1 border-t text-xs text-muted-foreground">Loading events…</div>
  }

  const events = eventsQuery.data ?? []
  if (events.length === 0) return null

  return (
    <SectionDivider>
      <SectionHeader>
        Events
      </SectionHeader>
      <div className="space-y-1">
        {events.map((ev) => (
          <div key={ev.id} className="text-xs">
            <span className="font-medium text-foreground">{ev.label}</span>
            {ev.type && (
              <span className="text-muted-foreground/70"> ({ev.type})</span>
            )}
          </div>
        ))}
      </div>
    </SectionDivider>
  )
}
