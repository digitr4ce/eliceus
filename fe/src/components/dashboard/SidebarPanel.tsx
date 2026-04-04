import { ChevronDown } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Separator } from "@/components/ui/separator"
import type { Entity, Event, Span } from "@/types"

type SidebarPanelProps = {
  spans: Span[]
  entities: Entity[]
  events: Event[]
}

function Section({
  title,
  children,
  defaultOpen = true,
}: {
  title: string
  children: React.ReactNode
  defaultOpen?: boolean
}) {
  return (
    <Collapsible defaultOpen={defaultOpen}>
      <CollapsibleTrigger asChild>
        <Button variant="ghost" size="sm" className="w-full justify-between">
          {title}
          <ChevronDown className="h-4 w-4 transition-transform data-[state=open]:rotate-180" />
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent>{children}</CollapsibleContent>
    </Collapsible>
  )
}

function ItemCard({
  id,
  label,
  subtitle,
  offsets,
}: {
  id: number
  label: string
  subtitle?: string
  offsets?: string
}) {
  return (
    <div className="rounded-md border bg-card p-2.5 text-xs shadow-sm">
      <div className="font-medium">
        #{id} {label}
        {offsets && (
          <span className="ml-1 text-muted-foreground">[{offsets}]</span>
        )}
      </div>
      {subtitle && (
        <div className="mt-1 text-muted-foreground">{subtitle}</div>
      )}
    </div>
  )
}

export function SidebarPanel({ spans, entities, events }: SidebarPanelProps) {
  return (
    <div className="space-y-1">
      <Section title="Spans">
        <Separator className="my-2" />
        <div className="space-y-2">
          {spans.length === 0 && (
            <p className="text-xs text-muted-foreground">No spans yet.</p>
          )}
          {spans.slice(0, 20).map((span) => (
            <ItemCard
              key={span.id}
              id={span.id}
              label={span.text.slice(0, 80)}
              offsets={`${span.start_offset}-${span.end_offset}`}
            />
          ))}
        </div>
      </Section>

      <Section title="Entities">
        <Separator className="my-2" />
        <div className="space-y-2">
          {entities.length === 0 && (
            <p className="text-xs text-muted-foreground">No entities yet.</p>
          )}
          {entities.slice(0, 20).map((entity) => (
            <ItemCard
              key={entity.id}
              id={entity.id}
              label={entity.label || "Unnamed"}
              subtitle={entity.type || "Unspecified"}
            />
          ))}
        </div>
      </Section>

      <Section title="Events">
        <Separator className="my-2" />
        <div className="space-y-2">
          {events.length === 0 && (
            <p className="text-xs text-muted-foreground">No events yet.</p>
          )}
          {events.slice(0, 20).map((event) => (
            <ItemCard
              key={event.id}
              id={event.id}
              label={event.label || "Unnamed"}
              subtitle={event.type || "Unspecified"}
            />
          ))}
        </div>
      </Section>
    </div>
  )
}
