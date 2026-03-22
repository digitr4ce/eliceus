import { useMemo, useRef, useState } from "react"
import { API_URL } from "@/api/client"
import {
  createDocument,
  createEntityFromSpan,
  createEventFromSpan,
  createLink,
  getDocument,
  listDocumentSpans,
} from "@/api/knowledge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { GraphView } from "@/components/GraphView"
import type { Document, Entity, Event, Span } from "@/types"

export function Dashboard() {
  const [activeTab, setActiveTab] = useState<"annotate" | "graph">("annotate")
  const [document, setDocument] = useState<Document | null>(null)
  const [documentTitle, setDocumentTitle] = useState("")
  const [documentBody, setDocumentBody] = useState("")
  const [documentIdInput, setDocumentIdInput] = useState("")
  const [spans, setSpans] = useState<Span[]>([])
  const [entities, setEntities] = useState<Entity[]>([])
  const [events, setEvents] = useState<Event[]>([])
  const [status, setStatus] = useState<string | null>(null)

  const [entityLabel, setEntityLabel] = useState("")
  const [entityType, setEntityType] = useState("")
  const [eventLabel, setEventLabel] = useState("")
  const [eventType, setEventType] = useState("")
  const [linkRelation, setLinkRelation] = useState("RELATED")
  const [linkFromId, setLinkFromId] = useState("")
  const [linkToId, setLinkToId] = useState("")

  const selectionRef = useRef<HTMLDivElement | null>(null)
  const [selection, setSelection] = useState<{
    text: string
    start: number
    end: number
  } | null>(null)

  const hasSelection = !!selection?.text

  const selectionSummary = useMemo(() => {
    if (!selection) {
      return "Select any text in the document to see offsets."
    }
    return `"${selection.text}" [${selection.start}, ${selection.end}]`
  }, [selection])

  const refreshSpans = async (docId: number) => {
    const latest = await listDocumentSpans(docId, 200, 0)
    setSpans(latest)
  }

  const handleSelection = () => {
    if (!selectionRef.current) return
    const selection = window.getSelection()
    if (!selection || selection.rangeCount === 0) return
    const range = selection.getRangeAt(0)
    if (!selectionRef.current.contains(range.commonAncestorContainer)) return
    const selectedText = range.toString()
    if (!selectedText.trim()) return

    const preRange = range.cloneRange()
    preRange.selectNodeContents(selectionRef.current)
    preRange.setEnd(range.startContainer, range.startOffset)
    const start = preRange.toString().length
    const end = start + selectedText.length
    setSelection({ text: selectedText, start, end })
  }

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
          <p className="text-sm text-muted-foreground">
            API base URL: {API_URL}
          </p>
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
        </header>

        {activeTab === "annotate" && (
          <>
            <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <Card className="border-foreground/10">
            <CardHeader>
              <CardTitle>Document Workspace</CardTitle>
              <CardDescription>
                Create or load a document, then select any text to start
                annotating.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-3">
                <Label htmlFor="doc-title">Title</Label>
                <Input
                  id="doc-title"
                  value={documentTitle}
                  onChange={(event) => setDocumentTitle(event.target.value)}
                  placeholder="Eliceus demo doc"
                />
                <Label htmlFor="doc-body">Body</Label>
                <textarea
                  id="doc-body"
                  className="min-h-[160px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm"
                  value={documentBody}
                  onChange={(event) => setDocumentBody(event.target.value)}
                  placeholder="Paste or type the text you want to annotate..."
                />
                <div className="flex flex-wrap gap-2">
                  <Button
                    onClick={async () => {
                      setStatus(null)
                      try {
                        const created = await createDocument({
                          title: documentTitle || null,
                          body: documentBody,
                        })
                        setDocument(created)
                        setEntities([])
                        setEvents([])
                        await refreshSpans(created.id)
                        setStatus("Document created.")
                      } catch (error) {
                        setStatus((error as Error).message)
                      }
                    }}
                    disabled={!documentBody}
                  >
                    Create Document
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={async () => {
                      if (!documentIdInput) return
                      setStatus(null)
                      try {
                        const loaded = await getDocument(
                          Number.parseInt(documentIdInput, 10),
                        )
                        setDocument(loaded)
                        setEntities([])
                        setEvents([])
                        await refreshSpans(loaded.id)
                        setStatus("Document loaded.")
                      } catch (error) {
                        setStatus((error as Error).message)
                      }
                    }}
                    disabled={!documentIdInput}
                  >
                    Load by ID
                  </Button>
                  <Input
                    value={documentIdInput}
                    onChange={(event) => setDocumentIdInput(event.target.value)}
                    placeholder="Document ID"
                    className="max-w-[160px]"
                  />
                </div>
                {status && (
                  <p className="text-sm text-muted-foreground">{status}</p>
                )}
              </div>

              <Separator />

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-medium">Text</h3>
                    <p className="text-sm text-muted-foreground">
                      Highlight any word or span to annotate it.
                    </p>
                  </div>
                  {document && (
                    <div className="text-xs text-muted-foreground">
                      Document #{document.id}
                    </div>
                  )}
                </div>
                <div
                  ref={selectionRef}
                  onMouseUp={handleSelection}
                  onKeyUp={handleSelection}
                  onTouchEnd={handleSelection}
                  className="min-h-[220px] whitespace-pre-wrap rounded-lg border border-dashed border-foreground/20 bg-white/70 p-4 text-sm leading-relaxed shadow-sm backdrop-blur"
                >
                  {document?.body ||
                    "Load or create a document to begin annotating."}
                </div>
                <div className="rounded-md border border-foreground/10 bg-white/70 px-4 py-3 text-sm text-muted-foreground shadow-sm">
                  Selection: {selectionSummary}
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="space-y-6">
            <Card className="border-foreground/10">
              <CardHeader>
                <CardTitle>Create Entity</CardTitle>
                <CardDescription>
                  Select any text and save it as an entity.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <Label htmlFor="entity-label">Label (optional)</Label>
                <Input
                  id="entity-label"
                  value={entityLabel}
                  onChange={(event) => setEntityLabel(event.target.value)}
                  placeholder="Auto uses selection text"
                />
                <Label htmlFor="entity-type">Type</Label>
                <Input
                  id="entity-type"
                  value={entityType}
                  onChange={(event) => setEntityType(event.target.value)}
                  placeholder="Person, Organization, Location..."
                />
                <Button
                  onClick={async () => {
                    if (!document || !selection) return
                    setStatus(null)
                    try {
                      const created = await createEntityFromSpan({
                        document_id: document.id,
                        start_offset: selection.start,
                        end_offset: selection.end,
                        text: selection.text,
                        label: entityLabel || null,
                        type: entityType || null,
                      })
                      setEntities((prev) => [created, ...prev])
                      await refreshSpans(document.id)
                      setStatus("Entity created.")
                    } catch (error) {
                      setStatus((error as Error).message)
                    }
                  }}
                  disabled={!document || !hasSelection}
                >
                  Save Entity
                </Button>
              </CardContent>
            </Card>

            <Card className="border-foreground/10">
              <CardHeader>
                <CardTitle>Create Event</CardTitle>
                <CardDescription>
                  Select a span that includes at least one entity.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <Label htmlFor="event-label">Label (optional)</Label>
                <Input
                  id="event-label"
                  value={eventLabel}
                  onChange={(event) => setEventLabel(event.target.value)}
                  placeholder="Auto uses selection text"
                />
                <Label htmlFor="event-type">Type</Label>
                <Input
                  id="event-type"
                  value={eventType}
                  onChange={(event) => setEventType(event.target.value)}
                  placeholder="Meeting, Contract, Incident..."
                />
                <Button
                  onClick={async () => {
                    if (!document || !selection) return
                    setStatus(null)
                    try {
                      const created = await createEventFromSpan({
                        document_id: document.id,
                        start_offset: selection.start,
                        end_offset: selection.end,
                        text: selection.text,
                        label: eventLabel || null,
                        type: eventType || null,
                      })
                      setEvents((prev) => [created, ...prev])
                      await refreshSpans(document.id)
                      setStatus("Event created.")
                    } catch (error) {
                      setStatus((error as Error).message)
                    }
                  }}
                  disabled={!document || !hasSelection}
                >
                  Save Event
                </Button>
              </CardContent>
            </Card>

            <Card className="border-foreground/10">
              <CardHeader>
                <CardTitle>Create Link</CardTitle>
                <CardDescription>
                  Link entities and events together in the graph.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid gap-2">
                  <Label htmlFor="link-from">From entity ID</Label>
                  <Input
                    id="link-from"
                    value={linkFromId}
                    onChange={(event) => setLinkFromId(event.target.value)}
                    placeholder="Entity ID"
                  />
                  <Label htmlFor="link-to">To entity ID</Label>
                  <Input
                    id="link-to"
                    value={linkToId}
                    onChange={(event) => setLinkToId(event.target.value)}
                    placeholder="Entity ID"
                  />
                  <Label htmlFor="link-relation">Relation</Label>
                  <Input
                    id="link-relation"
                    value={linkRelation}
                    onChange={(event) => setLinkRelation(event.target.value)}
                  />
                </div>
                <Button
                  onClick={async () => {
                    if (!linkFromId || !linkToId) return
                    setStatus(null)
                    try {
                      await createLink({
                        from_type: "entity",
                        from_id: Number.parseInt(linkFromId, 10),
                        to_type: "entity",
                        to_id: Number.parseInt(linkToId, 10),
                        relation: linkRelation,
                      })
                      setStatus("Link created.")
                    } catch (error) {
                      setStatus((error as Error).message)
                    }
                  }}
                  disabled={!linkFromId || !linkToId}
                >
                  Save Link
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="border-foreground/10">
            <CardHeader>
              <CardTitle>Spans</CardTitle>
              <CardDescription>Selections saved to the database.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {spans.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  No spans recorded yet.
                </p>
              )}
              {spans.slice(0, 8).map((span) => (
                <div
                  key={span.id}
                  className="rounded-md border border-foreground/10 bg-white/70 p-3 text-xs shadow-sm"
                >
                  <div className="font-medium">
                    #{span.id} [{span.start_offset}-{span.end_offset}]
                  </div>
                  <div className="text-muted-foreground">
                    {span.text.slice(0, 140)}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="border-foreground/10">
            <CardHeader>
              <CardTitle>Entities</CardTitle>
              <CardDescription>Created in this session.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {entities.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  Create an entity to see it here.
                </p>
              )}
              {entities.slice(0, 8).map((entity) => (
                <div
                  key={entity.id}
                  className="rounded-md border border-foreground/10 bg-white/70 p-3 text-xs shadow-sm"
                >
                  <div className="font-medium">
                    #{entity.id} {entity.label}
                  </div>
                  <div className="text-muted-foreground">
                    {entity.type || "Unspecified"}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="border-foreground/10">
            <CardHeader>
              <CardTitle>Events</CardTitle>
              <CardDescription>Created in this session.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {events.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  Create an event to see it here.
                </p>
              )}
              {events.slice(0, 8).map((eventItem) => (
                <div
                  key={eventItem.id}
                  className="rounded-md border border-foreground/10 bg-white/70 p-3 text-xs shadow-sm"
                >
                  <div className="font-medium">
                    #{eventItem.id} {eventItem.label}
                  </div>
                  <div className="text-muted-foreground">
                    {eventItem.type || "Unspecified"}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
        </>
        )}

        {activeTab === "graph" && (
          <GraphView />
        )}
      </div>
    </main>
  )
}
