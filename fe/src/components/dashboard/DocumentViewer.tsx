import { type RefObject } from "react"

import type { Document } from "@/types"

type DocumentViewerProps = {
  document: Document | null
  selectionRef: RefObject<HTMLDivElement | null>
  onSelectionChange: () => void
}

export function DocumentViewer({
  document,
  selectionRef,
  onSelectionChange,
}: DocumentViewerProps) {
  return (
    <div className="flex h-full w-full flex-col">
      {document && (
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold">
            {document.title || `Document #${document.id}`}
          </h2>
          <span className="text-xs text-muted-foreground">
            Document #{document.id}
          </span>
        </div>
      )}
      <div
        ref={selectionRef}
        onMouseUp={onSelectionChange}
        onKeyUp={onSelectionChange}
        onTouchEnd={onSelectionChange}
        className="w-full h-full select-text whitespace-pre-wrap rounded-lg border border-foreground/10 bg-white p-4 text-sm leading-relaxed shadow-sm"
      >
        {document?.body || "Select or create a document to begin annotating."}
      </div>
    </div>
  )
}
