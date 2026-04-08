import { ChevronDown, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"

interface SectionProps {
  title: string
  isOpen: boolean
  onToggle: () => void
  children: React.ReactNode
}

export function Section({
  title,
  isOpen,
  onToggle,
  children,
}: SectionProps) {
  const flexClass = isOpen ? "flex-1" : "flex-[0_0_auto]"

  return (
    <Collapsible open={isOpen} onOpenChange={onToggle} className={`flex min-h-0 flex-col ${flexClass}`}>
      <CollapsibleTrigger asChild>
        <Button variant="ghost" size="sm" className="w-full shrink-0 justify-between">
          {title}
          {isOpen ? (
            <ChevronDown className="h-4 w-4 transition-transform" />
          ) : (
            <ChevronRight className="h-4 w-4 transition-transform" />
          )}
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto p-0.5">
          {children}
        </div>
      </CollapsibleContent>
    </Collapsible>
  )
}