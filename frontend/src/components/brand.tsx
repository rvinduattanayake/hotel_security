import { ShieldCheckIcon } from "lucide-react"
import { cn } from "@/lib/utils"

/** Gold shield mark used in the navbar and on the login card. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "grid size-9 place-items-center rounded-lg bg-linear-to-br from-[#172033] to-[#24314d] text-gold shadow-sm ring-1 ring-white/10",
        className,
      )}
    >
      <ShieldCheckIcon className="size-[55%]" />
    </span>
  )
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("text-lg font-bold tracking-tight", className)}>
      Walawwa <span className="font-medium text-gold">Rockside</span>
    </span>
  )
}
