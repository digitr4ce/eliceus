import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { DocumentEmbeddingStatus } from "@/types"

interface DocumentSelectProps {
  documents: DocumentEmbeddingStatus[]
  value: number | null
  onChange: (docId: number | null) => void
  placeholder?: string
  showCounts?: boolean
}

export function DocumentSelect({
  documents,
  value,
  onChange,
  placeholder = "Select a document...",
  showCounts = false,
}: DocumentSelectProps) {
  return (
    <Select
      value={value ? String(value) : ""}
      onValueChange={(v) => onChange(Number(v))}
    >
      <SelectTrigger className="h-7 text-xs">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {documents.map((doc) => (
          <SelectItem key={doc.document_id} value={String(doc.document_id)}>
            {doc.document_title || `Document ${doc.document_id}`}
            {showCounts && ` (${doc.embedded_parts}/${doc.total_parts})`}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
