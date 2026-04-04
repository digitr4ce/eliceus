import * as React from "react"

import { twMerge } from "tailwind-merge"

type LegendBadgeProps = React.ComponentProps<"div"> & {
  dotColor: string
  dotBorderColor: string
}

function LegendBadge({ className, dotColor, dotBorderColor, children, ...props }: LegendBadgeProps) {
  return (
    <div
      className={twMerge("flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium shadow-sm border", className)}
      {...props}
    >
      <div className="h-2 w-2 rounded-full border" style={{ background: dotColor, borderColor: dotBorderColor }} />
      {children}
    </div>
  )
}

export { LegendBadge }
