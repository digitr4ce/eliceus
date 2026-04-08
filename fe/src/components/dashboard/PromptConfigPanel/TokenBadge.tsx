import { TEXT_XS } from "@/lib/constants"

export function TokenBadge({
  label,
  onClick,
}: {
  label: string
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center rounded-md border border-dashed border-primary/50 bg-primary/5 px-2 py-0.5 ${TEXT_XS} font-mono font-medium text-primary transition-colors hover:bg-primary/10 hover:border-primary`}
      title="Click to insert into prompt"
    >
      {label}
    </button>
  )
}