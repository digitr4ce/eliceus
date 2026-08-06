import { useState } from "react"

import type { Annotation, Entity, SidebarNavigationHandler } from "@/types"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { EventHoverPanel } from "./EventHoverPanel"
import { EVENT_BG_OPACITY } from "./constants"

type EventMarkProps = {
  content: string
  annotation: Annotation
  color: string
  borderColor: string | null
  onShowInSidebar: SidebarNavigationHandler
  highlighted?: boolean
  entities?: Entity[]
}

export function EventMark({ content, annotation, color, borderColor, onShowInSidebar, highlighted, entities }: EventMarkProps) {
  const [open, setOpen] = useState(false)
  const border = borderColor ?? color

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <span
          data-span-id={annotation.span_id}
          data-highlighted={highlighted ? "true" : undefined}
          className="rounded-sm px-0.5 cursor-pointer transition-colors hover:brightness-110"
          style={{
            backgroundColor: `${color}${Math.round(EVENT_BG_OPACITY * 255).toString(16).padStart(2, "0")}`,
            border: `2px dashed ${border}`,
            position: highlighted ? ("relative" as const) : undefined,
          }}
          onClick={(e) => { e.stopPropagation(); setOpen(true) }}
        >
          {highlighted && (
            <span className="absolute inset-0 -inset-y-0.5 rounded-sm bg-amber-300/50 animate-pulse pointer-events-none" style={{ boxShadow: "0 0 0 2px rgba(251, 191, 36, 0.6)" }} />
          )}
          <span className={highlighted ? "relative" : undefined}>{content}</span>
        </span>
      </PopoverTrigger>
      <PopoverContent className="w-72 p-3" align="start" sideOffset={6}>
        <EventHoverPanel annotation={annotation} color={color} entities={entities} onClose={() => setOpen(false)} onShowInSidebar={onShowInSidebar} />
      </PopoverContent>
    </Popover>
  )
}
