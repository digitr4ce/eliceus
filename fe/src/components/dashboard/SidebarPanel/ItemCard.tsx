interface ItemCardProps {
  id: number
  label: string
  subtitle?: string
  offsets?: string
}

export function ItemCard({
  id,
  label,
  subtitle,
  offsets,
}: ItemCardProps) {
  return (
    <div className="rounded-md border bg-card p-2.5 text-xs shadow-sm">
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