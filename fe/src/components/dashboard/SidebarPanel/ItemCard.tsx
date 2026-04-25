interface ItemCardProps {
  id: number
  label: string
  subtitle?: string
  offsets?: string
  onClick?: () => void
  dataItemId?: string
}

export function ItemCard({
  id,
  label,
  subtitle,
  offsets,
  onClick,
  dataItemId,
}: ItemCardProps) {
  return (
    <div
      data-item-id={dataItemId}
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault()
          onClick?.()
        }
      }}
      className="cursor-pointer rounded-md border bg-card p-2.5 text-xs shadow-sm transition-colors hover:bg-accent/50"
    >
      <div className="font-medium">
        #{id} {label}
        {offsets && (
          <span className="ml-1 text-muted-foreground">[{offsets}]</span>
        )}
      </div>
      {subtitle && (
        <div className="mt-1 text-muted-foreground">{subtitle}</div>
      )}
    </div>
  )
}