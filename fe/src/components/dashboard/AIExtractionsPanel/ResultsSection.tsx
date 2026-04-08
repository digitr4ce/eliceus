import { ChevronDown } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Separator } from "@/components/ui/separator"
import { TEXT_XS_FONT_MEDIUM } from "@/lib/constants"

interface ResultsSectionProps {
  title: string
  count: number
  children: React.ReactNode
}

export function ResultsSection({
  title,
  count,
  children,
}: ResultsSectionProps) {
  return (
    <Collapsible defaultOpen={count > 0}>
      <CollapsibleTrigger asChild>
        <Button variant="ghost" size="sm" className="w-full justify-between">
          <span className="flex items-center gap-1.5">
            {title}
            <span className={`rounded-full bg-muted px-1.5 py-0.5 ${TEXT_XS_FONT_MEDIUM}`}>
              {count}
            </span>
          </span>
          <ChevronDown className="h-3 w-3 transition-transform data-[state=open]:rotate-180" />
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <Separator className="my-1" />
        <div className="space-y-1.5">{children}</div>
      </CollapsibleContent>
    </Collapsible>
  )
}