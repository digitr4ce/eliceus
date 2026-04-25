import { useState } from "react"

import type { Annotation, SidebarNavigationHandler } from "@/types"
import { EVENT_BG_OPACITY } from "./constants"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { EventHoverPanel } from "./EventHoverPanel"

type EventMarkProps = {
  content: string
  annotation: Annotation
  color: string
  borderColor: string | null
  onClick?: (annotation: Annotation) => void
  onShowInSidebar: SidebarNavigationHandler
}

export function EventMark({ content, annotation, color, borderColor, onClick, onShowInSidebar }: EventMarkProps) {
  const [open, setOpen] = useState(false)

  const bgColor = `${color}${Math.round(EVENT_BG_OPACITY * 255).toString(16).padStart(2, "0")}`
  const border = borderColor ?? color

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <span
          data-span-id={annotation.span_id}
          className="rounded-sm px-0.5 cursor-pointer transition-colors hover:brightness-110"
          style={{ backgroundColor: bgColor, border: `2px dashed ${border}` }}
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
        <EventHoverPanel annotation={annotation} color={color} onClose={() => setOpen(false)} onShowInSidebar={onShowInSidebar} />
      </PopoverContent>
    </Popover>
  )
}
