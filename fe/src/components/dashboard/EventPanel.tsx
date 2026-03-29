import { useCreateEventFromSpanMutation } from "@/api/knowledge"
import { KnowledgeNodePanel } from "@/components/dashboard/KnowledgeNodePanel"
import type { Event } from "@/types"
import type { TextSelection } from "@/hooks/useSelection"

type EventPanelProps = {
  documentId: number | null
  selection: TextSelection | null
  events: Event[]
  onEventCreated: (event: Event) => Promise<void>
  onStatus: (status: string | null) => void
}

export function EventPanel({
  documentId,
  selection,
  events,
  onEventCreated,
  onStatus,
}: EventPanelProps) {
  const createEventMutation = useCreateEventFromSpanMutation()

  return (
    <KnowledgeNodePanel
      title="Create Event"
      description="Select a span that includes at least one entity."
      listTitle="Events"
      emptyState="Create an event to see it here."
      typePlaceholder="Meeting, Contract, Incident..."
      documentId={documentId}
      selection={selection}
      items={events}
      createNode={createEventMutation.mutateAsync}
      isSubmitting={createEventMutation.isPending}
      onCreated={onEventCreated}
      onStatus={onStatus}
    />
  )
}
