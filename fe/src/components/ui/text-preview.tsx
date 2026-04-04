import * as React from "react"

import { twMerge } from "tailwind-merge"

function TextPreview({ className, children, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={twMerge("rounded-md border bg-muted px-3 py-2 text-xs text-muted-foreground", className)}
      {...props}
    >
      {children}
    </div>
  )
}

export { TextPreview }
