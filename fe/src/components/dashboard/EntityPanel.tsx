import { useCreateEntityFromSpanMutation } from "@/api/knowledge"
import { KnowledgeNodePanel } from "@/components/dashboard/KnowledgeNodePanel"
import type { Entity } from "@/types"
import type { TextSelection } from "@/hooks/useSelection"

type EntityPanelProps = {
  documentId: number | null
  selection: TextSelection | null
  entities: Entity[]
  onEntityCreated: (entity: Entity) => Promise<void>
  onStatus: (status: string | null) => void
}

export function EntityPanel({
  documentId,
  selection,
  entities,
  onEntityCreated,
  onStatus,
}: EntityPanelProps) {
  const createEntityMutation = useCreateEntityFromSpanMutation()

  return (
    <KnowledgeNodePanel
      title="Create Entity"
      description="Select any text and save it as an entity."
      listTitle="Entities"
      emptyState="Create an entity to see it here."
      typePlaceholder="Person, Organization, Location..."
      documentId={documentId}
      selection={selection}
      items={entities}
      createNode={createEntityMutation.mutateAsync}
      isSubmitting={createEntityMutation.isPending}
      onCreated={onEntityCreated}
      onStatus={onStatus}
    />
  )
}
