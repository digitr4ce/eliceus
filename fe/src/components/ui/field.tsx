import * as React from "react"

import { twMerge } from "tailwind-merge"

function FieldGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="field-group"
      className={twMerge("space-y-3", className)}
      {...props}
    />
  )
}

function Field({
  className,
  "data-invalid": dataInvalid,
  "data-disabled": dataDisabled,
  ...props
}: React.ComponentProps<"div"> & {
  "data-invalid"?: boolean
  "data-disabled"?: boolean
}) {
  return (
    <div
      data-slot="field"
      data-invalid={dataInvalid || undefined}
      data-disabled={dataDisabled || undefined}
      className={twMerge(
        "grid gap-1.5 group/field",
        dataDisabled && "opacity-50",
        className
      )}
      {...props}
    />
  )
}

function FieldLabel({
  className,
  ...props
}: React.ComponentProps<"label">) {
  return (
    <label
      data-slot="field-label"
      className={twMerge(
        "text-xs font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-50",
        className
      )}
      {...props}
    />
  )
}

function FieldDescription({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="field-description"
      className={twMerge("text-[10px] text-muted-foreground", className)}
      {...props}
    />
  )
}

function FieldError({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="field-error"
      className={twMerge("text-[10px] font-medium text-destructive", className)}
      {...props}
    />
  )
}

export { Field, FieldGroup, FieldLabel, FieldDescription, FieldError }
