import { Tags } from "lucide-react"

import { Card } from "@/components/ui/card"

export function ClassificationPanel() {
  return (
    <div className="flex min-h-full w-full items-center justify-center p-4">
      <Card className="flex max-w-sm flex-col items-center gap-4 p-8 text-center">
        <div className="rounded-full bg-amber-500/10 p-3">
          <Tags className="h-6 w-6 text-amber-500" />
        </div>
        <div>
          <span className="inline-flex items-center rounded-full bg-amber-500/10 px-2.5 py-0.5 text-xs font-medium text-amber-600 dark:text-amber-400">
            COMING SOON
          </span>
        </div>
        <div className="space-y-1">
          <h3 className="text-sm font-medium">Classification</h3>
          <p className="text-xs text-muted-foreground">
            Build document categorization models with MLP and scikit-learn
            classifiers. Define classes and train on annotated documents.
          </p>
        </div>
      </Card>
    </div>
  )
}
