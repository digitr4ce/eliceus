import { useState } from "react"

import type { Annotation, Entity, SidebarNavigationHandler } from "@/types"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { ENTITY_BG_OPACITY } from "./constants"
import { EntityHoverPanel } from "./EntityHoverPanel"

type EntityMarkProps = {
  content: string
  annotation: Annotation
  color: string
  borderColor: string | null
  entities: Entity[]
  onClick?: (annotation: Annotation) => void
  onShowInSidebar: SidebarNavigationHandler
}

export function EntityMark({ content, annotation, color, borderColor, entities, onClick, onShowInSidebar }: EntityMarkProps) {
  const [open, setOpen] = useState(false)

  const bgColor = `${color}${Math.round(ENTITY_BG_OPACITY * 255).toString(16).padStart(2, "0")}`
  const border = borderColor ?? color

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <span
          data-span-id={annotation.span_id}
          className="rounded-sm px-0.5 cursor-pointer transition-colors hover:brightness-110"
          style={{ backgroundColor: bgColor, border: `2px solid ${border}` }}
          onClick={(e) => {
            e.stopPropagation()
            setOpen(true)
            onClick?.(annotation)
          }}
        >
          {content}
        </span>
      </PopoverTrigger>
      <PopoverContent
        className="w-72 p-3"
        align="start"
        sideOffset={6}
      >
        <EntityHoverPanel
          annotation={annotation}
          color={color}
          entities={entities}
          onClose={() => setOpen(false)}
          onShowInSidebar={onShowInSidebar}
        />
      </PopoverContent>
    </Popover>
  )
}
