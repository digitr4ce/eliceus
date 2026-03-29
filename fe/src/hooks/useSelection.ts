import { useCallback, useMemo, useRef, useState } from "react"

export type TextSelection = {
  text: string
  start: number
  end: number
}

export function useSelection() {
  const selectionRef = useRef<HTMLDivElement | null>(null)
  const [selection, setSelection] = useState<TextSelection | null>(null)

  const handleSelection = useCallback(() => {
    if (!selectionRef.current) return
    const selectionRange = window.getSelection()
    if (!selectionRange || selectionRange.rangeCount === 0) return
    const range = selectionRange.getRangeAt(0)
    if (!selectionRef.current.contains(range.commonAncestorContainer)) return
    const selectedText = range.toString()
    if (!selectedText.trim()) return

    const preRange = range.cloneRange()
    preRange.selectNodeContents(selectionRef.current)
    preRange.setEnd(range.startContainer, range.startOffset)
    const start = preRange.toString().length
    const end = start + selectedText.length
    setSelection({ text: selectedText, start, end })
  }, [])

  const selectionSummary = useMemo(() => {
    if (!selection) {
      return "Select any text in the document to see offsets."
    }
    return `"${selection.text}" [${selection.start}, ${selection.end}]`
  }, [selection])

  const clearSelection = useCallback(() => {
    setSelection(null)
  }, [])

  return {
    selectionRef,
    selection,
    selectionSummary,
    handleSelection,
    clearSelection,
  }
}
