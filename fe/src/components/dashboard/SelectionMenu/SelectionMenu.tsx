import { useEffect, useLayoutEffect, useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import type { TextSelection } from "@/hooks/useSelection"
import { TEXT_XS } from "@/lib/constants"

type SelectionMenuProps = {
  selection: TextSelection | null
  onEntity: () => void
  onEvent: () => void
  onLink: () => void
}

interface MenuPosition {
  top: number
  left: number
}

function measurePosition(): MenuPosition | null {
  const range = window.getSelection()?.getRangeAt(0)
  if (!range) return null

  const rect = range.getBoundingClientRect()
  const menuWidth = 220

  return {
    top: rect.top + window.scrollY - 8,
    left: Math.min(
      rect.left + rect.width / 2 - menuWidth / 2,
      window.innerWidth - menuWidth - 16,
    ),
  }
}

export function SelectionMenu({
  selection,
  onEntity,
  onEvent,
  onLink,
}: SelectionMenuProps) {
  const [position, setPosition] = useState<MenuPosition | null>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  // Measure position from DOM when selection changes.
  // DOM measurement requires an effect; position is inherently a side-effect of selection.
  /* eslint-disable react-hooks/set-state-in-effect -- DOM measurement requires effect */
  useLayoutEffect(() => {
    if (!selection || !selection.text.trim()) {
      setPosition(null)
      return
    }
    setPosition(measurePosition())
  }, [selection])

  useLayoutEffect(() => {
    if (!position || !menuRef.current) return

    const rect = menuRef.current.getBoundingClientRect()
    if (rect.top < 0) {
      setPosition((prev) =>
        prev ? { ...prev, top: prev.top + Math.abs(rect.top) + 8 } : null,
      )
    }
  }, [position])
  /* eslint-enable react-hooks/set-state-in-effect */

  // Dismiss on outside click.
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setPosition(null)
      }
    }
    document.addEventListener("mousedown", handler)
    return () => document.removeEventListener("mousedown", handler)
  }, [])

  if (!position || !selection) return null

  return (
    <div
      ref={menuRef}
      className="fixed z-50 w-56 rounded-lg border bg-white p-2 shadow-lg"
      style={{
        top: position.top,
        left: Math.max(8, position.left),
      }}
    >
      <div className={`px-2 py-1.5 ${TEXT_XS} font-medium text-muted-foreground`}>
        Create knowledge graph element
      </div>
      <Separator className="my-1" />
      <div className="flex flex-col gap-0.5">
        <Button
          variant="ghost"
          size="sm"
          onClick={onEntity}
          className={`w-full justify-start ${TEXT_XS}`}
        >
          Entity
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={onEvent}
          className={`w-full justify-start ${TEXT_XS}`}
        >
          Event
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={onLink}
          className={`w-full justify-start ${TEXT_XS}`}
        >
          Relation
        </Button>
      </div>
    </div>
  )
}