import * as React from "react"

import { twMerge } from "tailwind-merge"

function FormField({ className, children, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={twMerge("grid gap-2", className)}
      {...props}
    >
      {children}
    </div>
  )
}

function FormGrid({ className, children, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={twMerge("grid gap-4 py-2", className)}
      {...props}
    >
      {children}
    </div>
  )
}

export { FormField, FormGrid }
