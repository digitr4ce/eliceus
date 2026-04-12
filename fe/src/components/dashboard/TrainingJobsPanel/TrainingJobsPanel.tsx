import { ListTodo } from "lucide-react"

import { Card } from "@/components/ui/card"

export function TrainingJobsPanel() {
  return (
    <div className="flex min-h-full w-full items-center justify-center p-4">
      <Card className="flex max-w-sm flex-col items-center gap-4 p-8 text-center">
        <div className="rounded-full bg-amber-500/10 p-3">
          <ListTodo className="h-6 w-6 text-amber-500" />
        </div>
        <div>
          <span className="inline-flex items-center rounded-full bg-amber-500/10 px-2.5 py-0.5 text-xs font-medium text-amber-600 dark:text-amber-400">
            COMING SOON
          </span>
        </div>
        <div className="space-y-1">
          <h3 className="text-sm font-medium">Training Jobs</h3>
          <p className="text-xs text-muted-foreground">
            Monitor and manage training jobs. View status, progress logs,
            and control running experiments from a single dashboard.
          </p>
        </div>
      </Card>
    </div>
  )
}
