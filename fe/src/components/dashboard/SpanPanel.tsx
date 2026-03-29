import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import type { Span } from "@/types"

type SpanPanelProps = {
  spans: Span[]
}

export function SpanPanel({ spans }: SpanPanelProps) {
  return (
    <Card className="border-foreground/10">
      <CardHeader>
        <CardTitle>Spans</CardTitle>
        <CardDescription>Selections saved to the database.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {spans.length === 0 && (
          <p className="text-sm text-muted-foreground">No spans recorded yet.</p>
        )}
        {spans.slice(0, 8).map((span) => (
          <div
            key={span.id}
            className="rounded-md border border-foreground/10 bg-white/70 p-3 text-xs shadow-sm"
          >
            <div className="font-medium">
              #{span.id} [{span.start_offset}-{span.end_offset}]
            </div>
            <div className="text-muted-foreground">{span.text.slice(0, 140)}</div>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}
