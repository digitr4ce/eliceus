import { useState } from "react"

import { API_URL } from "@/api/config"
import { useDocumentSpansQuery } from "@/api/knowledge"
import { GraphView } from "@/components/GraphView"
import { DocumentWorkspace } from "@/components/dashboard/DocumentWorkspace"
import { EntityPanel } from "@/components/dashboard/EntityPanel"
import { EventPanel } from "@/components/dashboard/EventPanel"
import { LinkPanel } from "@/components/dashboard/LinkPanel"
import { SpanPanel } from "@/components/dashboard/SpanPanel"
import { Button } from "@/components/ui/button"
import { useSelection } from "@/hooks/useSelection"
import type { Document, Entity, Event } from "@/types"

export function Dashboard() {
  const [activeTab, setActiveTab] = useState<"annotate" | "graph">("annotate")
  const [document, setDocument] = useState<Document | null>(null)
  const [entities, setEntities] = useState<Entity[]>([])
  const [events, setEvents] = useState<Event[]>([])
  const [status, setStatus] = useState<string | null>(null)

  const {
    selectionRef,
    selection,
    selectionSummary,
    handleSelection,
    clearSelection,
  } = useSelection()
  const spansQuery = useDocumentSpansQuery(document?.id ?? null, 200, 0)
  const spans = spansQuery.data ?? []

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_#f5f1ff,_#ffffff_55%)] px-6 py-10">
      <div className="mx-auto max-w-6xl space-y-8">
        <header className="space-y-2">
          <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">
            Eliceus Studio
          </p>
          <h1 className="text-3xl font-semibold tracking-tight">
            Annotate text into entities, events, and links
          </h1>
          <p className="text-sm text-muted-foreground">API base URL: {API_URL}</p>
          <div className="flex gap-2 pt-4">
            <Button
              variant={activeTab === "annotate" ? "default" : "outline"}
              onClick={() => setActiveTab("annotate")}
            >
              Annotator
            </Button>
            <Button
              variant={activeTab === "graph" ? "default" : "outline"}
              onClick={() => setActiveTab("graph")}
            >
              Graph Visualization
            </Button>
          </div>
          {status && <p className="pt-2 text-sm text-muted-foreground">{status}</p>}
        </header>

        {activeTab === "annotate" && (
          <>
            <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
              <DocumentWorkspace
                document={document}
                selectionRef={selectionRef}
                selectionSummary={selectionSummary}
                onSelectionChange={handleSelection}
                onDocumentReady={async (nextDocument) => {
                  setDocument(nextDocument)
                  setEntities([])
                  setEvents([])
                  clearSelection()
                }}
                onStatus={setStatus}
              />

              <div className="space-y-6">
                <EntityPanel
                  documentId={document?.id ?? null}
                  selection={selection}
                  entities={entities}
                  onEntityCreated={async (entity) => {
                    setEntities((prev) => [entity, ...prev])
                  }}
                  onStatus={setStatus}
                />

                <EventPanel
                  documentId={document?.id ?? null}
                  selection={selection}
                  events={events}
                  onEventCreated={async (eventItem) => {
                    setEvents((prev) => [eventItem, ...prev])
                  }}
                  onStatus={setStatus}
                />

                <LinkPanel onStatus={setStatus} />
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
              <SpanPanel spans={spans} />
            </div>
          </>
        )}

        {activeTab === "graph" && <GraphView />}
      </div>
    </main>
  )
}
