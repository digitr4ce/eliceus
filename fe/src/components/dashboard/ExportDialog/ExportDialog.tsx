import { useState } from "react"
import { Download, FileText } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import type { ExportFormat } from "@/types"

type ExportDialogProps = {
  documentId: number
  onExport: (
    documentId: number,
    format: ExportFormat,
    template?: string,
  ) => void
}

const FORMAT_OPTIONS: { value: ExportFormat; label: string; category: string }[] = [
  { value: "json", label: "JSON", category: "Structured" },
  { value: "csv", label: "CSV", category: "Structured" },
  { value: "parquet", label: "Parquet", category: "Structured" },
  { value: "bio", label: "BIO/IOB2", category: "ML Training" },
  { value: "jsonl", label: "JSONL (instruction-tuning)", category: "ML Training" },
  { value: "spacy", label: "spaCy", category: "ML Training" },
  { value: "graphml", label: "GraphML", category: "Graph" },
  { value: "graphson", label: "GraphSON", category: "Graph" },
  { value: "cypher", label: "Cypher (AGE/Neo4j)", category: "Graph" },
  { value: "custom", label: "Custom Template", category: "Custom" },
]

export function ExportDialog({ documentId, onExport }: ExportDialogProps) {
  const [format, setFormat] = useState<ExportFormat>("json")
  const [template, setTemplate] = useState("")
  const [open, setOpen] = useState(false)

  const handleExport = () => {
    onExport(documentId, format, format === "custom" ? template : undefined)
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="text-xs">
          <Download className="mr-1.5 h-3.5 w-3.5" />
          Export
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            Export Annotations
          </DialogTitle>
          <DialogDescription>
            Choose a format to export entities, events, and relations.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div>
            <Label htmlFor="export-format" className="text-xs">Format</Label>
            <Select
              value={format}
              onValueChange={(v) => setFormat(v as ExportFormat)}
            >
              <SelectTrigger id="export-format" className="text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FORMAT_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value} className="text-xs">
                    {opt.label}
                    <span className="ml-2 text-muted-foreground">({opt.category})</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {format === "custom" && (
            <div>
              <Label htmlFor="export-template" className="text-xs">
                Jinja2 Template
              </Label>
              <Textarea
                id="export-template"
                value={template}
                onChange={(e) => setTemplate(e.target.value)}
                placeholder={`{% for entity in entities %}\nENTITY: {{ entity.label }} | {{ entity.type }}\n{% endfor %}`}
                className="font-mono text-xs"
                rows={8}
              />
            </div>
          )}
        </div>

        <DialogFooter>
          <Button size="sm" className="text-xs" onClick={handleExport}>
            <Download className="mr-1.5 h-3.5 w-3.5" />
            Export
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
