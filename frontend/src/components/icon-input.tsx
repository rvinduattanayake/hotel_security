import type { ComponentProps, ReactNode } from "react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"

type FieldProps = ComponentProps<typeof Input> & {
  id: string
  label: string
  icon: ReactNode
  error?: string
  hint?: ReactNode
  /** Element inside the right edge of the input (e.g. a show-password button). */
  end?: ReactNode
}

/** Labelled input with a leading icon, inline error and optional hint. */
export function IconField({ id, label, icon, error, hint, end, className, ...props }: FieldProps) {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined

  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground [&_svg]:size-4">
          {icon}
        </span>
        <Input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn("h-10 bg-card pl-9", end && "pr-10", className)}
          {...props}
        />
        {end && <span className="absolute top-1/2 right-1.5 -translate-y-1/2">{end}</span>}
      </div>
      {error ? (
        <p id={`${id}-error`} className="text-xs font-medium text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="flex items-center gap-1.5 text-xs text-muted-foreground [&_svg]:size-3.5">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
