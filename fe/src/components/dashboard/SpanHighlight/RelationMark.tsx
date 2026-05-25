import { useState } from "react"

import type { Annotation, Entity, Event, SidebarNavigationHandler } from "@/types"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { RelationHoverPanel } from "./RelationHoverPanel"
import { RELATION_BG_OPACITY } from "./constants"

type RelationMarkProps = {
  content: string
  annotation: Annotation
  color: string
  borderColor: string | null
  entities: Entity[]
  events: Event[]
  relationTypeColors: Record<string, string> | null
  onShowInSidebar: SidebarNavigationHandler
}

export function RelationMark({ content, annotation, color, borderColor, entities, events, relationTypeColors, onShowInSidebar }: RelationMarkProps) {
  const [open, setOpen] = useState(false)
  const border = borderColor ?? color

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <span
          data-span-id={annotation.span_id}
          className="rounded-sm px-0.5 cursor-pointer transition-colors hover:brightness-110"
          style={{
            backgroundColor: `${color}${Math.round(RELATION_BG_OPACITY * 255).toString(16).padStart(2, "0")}`,
            borderBottom: `3px solid ${border}`,
          }}
          onClick={(e) => { e.stopPropagation(); setOpen(true) }}
        >
          {content}
        </span>
      </PopoverTrigger>
      <PopoverContent className="w-72 p-3" align="start" sideOffset={6}>
        <RelationHoverPanel annotation={annotation} color={color} entities={entities} events={events} relationTypeColors={relationTypeColors} onClose={() => setOpen(false)} onShowInSidebar={onShowInSidebar} />
      </PopoverContent>
    </Popover>
  )
}
