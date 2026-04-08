import { AlertCircle } from "lucide-react"

import { twMerge } from "tailwind-merge"

type ErrorBannerProps = {
  message: string
  className?: string
}

export function ErrorBanner({ message, className }: ErrorBannerProps) {
  return (
    <div
      className={twMerge(
        "flex items-start gap-2 rounded-md border border-destructive/50 bg-destructive/10 p-3 text-xs text-destructive",
        className,
      )}
    >
      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
      <span>{message}</span>
    </div>
  )
}
