import { twMerge } from "tailwind-merge"

type SectionDividerProps = React.ComponentProps<"div"> & {
  spacing?: "sm" | "md"
}

function SectionDivider({ className, spacing = "sm", children, ...props }: SectionDividerProps) {
  return (
    <div
      className={twMerge(
        "border-t",
        spacing === "sm" ? "pt-1 space-y-1.5" : "pt-1 space-y-2",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  )
}

export { SectionDivider }
