import { useState } from "react"

import type { Annotation, Entity, SidebarNavigationHandler } from "@/types"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { EntityHoverPanel } from "./EntityHoverPanel"
import { ENTITY_BG_OPACITY } from "./constants"

type EntityMarkProps = {
  content: string
  annotation: Annotation
  color: string
  borderColor: string | null
  entities: Entity[]
  onShowInSidebar: SidebarNavigationHandler
}

export function EntityMark({ content, annotation, color, borderColor, entities, onShowInSidebar }: EntityMarkProps) {
  const [open, setOpen] = useState(false)
  const border = borderColor ?? color

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <span
          data-span-id={annotation.span_id}
          className="rounded-sm px-0.5 cursor-pointer transition-colors hover:brightness-110"
          style={{
            backgroundColor: `${color}${Math.round(ENTITY_BG_OPACITY * 255).toString(16).padStart(2, "0")}`,
            border: `2px solid ${border}`,
          }}
          onClick={(e) => { e.stopPropagation(); setOpen(true) }}
        >
          {content}
        </span>
      </PopoverTrigger>
      <PopoverContent className="w-72 p-3" align="start" sideOffset={6}>
        <EntityHoverPanel annotation={annotation} color={color} entities={entities} onClose={() => setOpen(false)} onShowInSidebar={onShowInSidebar} />
      </PopoverContent>
    </Popover>
  )
}
