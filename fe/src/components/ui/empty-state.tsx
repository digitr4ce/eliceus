import * as React from "react"

import { twMerge } from "tailwind-merge"

function EmptyState({ className, children, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      className={twMerge("text-xs text-muted-foreground", className)}
      {...props}
    >
      {children}
    </p>
  )
}

export { EmptyState }
