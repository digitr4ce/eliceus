import { useEffect, useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import type { TextSelection } from "@/hooks/useSelection"

type SelectionMenuProps = {
  selection: TextSelection | null
  onEntity: () => void
  onEvent: () => void
  onLink: () => void
}

export function SelectionMenu({
  selection,
  onEntity,
  onEvent,
  onLink,
}: SelectionMenuProps) {
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!selection || !selection.text.trim()) {
      setPosition(null)
      return
    }

    const range = window.getSelection()?.getRangeAt(0)
    if (!range) return

    const rect = range.getBoundingClientRect()
    const menuWidth = 220

    setPosition({
      top: rect.top + window.scrollY - 8,
      left: Math.min(
        rect.left + rect.width / 2 - menuWidth / 2,
        window.innerWidth - menuWidth - 16,
      ),
    })
  }, [selection])

  useEffect(() => {
    if (!position || !menuRef.current) return

    const rect = menuRef.current.getBoundingClientRect()
    if (rect.top < 0) {
      setPosition((prev) =>
        prev
          ? {
              ...prev,
              top: prev.top + Math.abs(rect.top) + 8,
            }
          : null,
      )
    }
  }, [position])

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
      <div className="px-2 py-1.5 text-xs font-medium text-muted-foreground">
        Create knowledge graph element
      </div>
      <Separator className="my-1" />
      <div className="flex flex-col gap-0.5">
        <Button
          variant="ghost"
          size="sm"
          onClick={onEntity}
          className="w-full justify-start text-xs"
        >
          Entity
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={onEvent}
          className="w-full justify-start text-xs"
        >
          Event
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={onLink}
          className="w-full justify-start text-xs"
        >
          Link
        </Button>
      </div>
    </div>
  )
}
