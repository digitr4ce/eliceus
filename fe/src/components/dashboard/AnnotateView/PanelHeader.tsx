import { ChevronDown, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"

interface PanelHeaderProps {
  title: string
  isOpen: boolean
  onToggle: () => void
}

export function PanelHeader({
  title,
  isOpen,
  onToggle,
}: PanelHeaderProps) {
  return (
    <Button
      variant="ghost"
      size="sm"
      className="w-full shrink-0 justify-between border-b px-3 py-2 hover:bg-muted/50"
      onClick={onToggle}
    >
      <span className="text-xs font-semibold">{title}</span>
      {isOpen ? (
        <ChevronDown className="h-3.5 w-3.5" />
      ) : (
        <ChevronRight className="h-3.5 w-3.5" />
      )}
    </Button>
  )
}