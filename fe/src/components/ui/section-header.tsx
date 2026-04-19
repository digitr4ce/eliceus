import { twMerge } from "tailwind-merge"

type SectionHeaderProps = React.ComponentProps<"div">

function SectionHeader({ className, children, ...props }: SectionHeaderProps) {
  return (
    <div
      className={twMerge("text-[10px] font-medium uppercase tracking-wider text-muted-foreground/60", className)}
      {...props}
    >
      {children}
    </div>
  )
}

export { SectionHeader }
