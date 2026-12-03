import { EyeIcon, EyeOffIcon, Loader2Icon } from "lucide-react"
import { useEffect, useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useRevealPhone, type Customer } from "./customers"

const REVEAL_SECONDS = 30

/**
 * Admins see the number. Receptionists see "•••• •••• 4567" and can reveal the
 * full number — each reveal is recorded in the audit log, and it re-masks
 * itself after 30 seconds.
 */
export function PhoneCell({ customer }: { customer: Customer }) {
  const reveal = useRevealPhone()
  const [revealed, setRevealed] = useState<string | null>(null)

  useEffect(() => {
    if (revealed === null) return
    const timer = setTimeout(() => setRevealed(null), REVEAL_SECONDS * 1000)
    return () => clearTimeout(timer)
  }, [revealed])

  if (customer.phone === null) {
    return <span className="text-destructive">Unreadable</span>
  }

  if (!customer.phone_masked) {
    return <span className="font-mono text-xs tabular-nums">{customer.phone}</span>
  }

  const onReveal = () =>
    reveal.mutate(customer.id, {
      onSuccess: ({ phone }) => {
        setRevealed(phone ?? "Unreadable")
        toast.info("Access recorded", { description: `Viewing ${customer.full_name}'s number was logged.` })
      },
      onError: (error) => toast.error(error.message),
    })

  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="font-mono text-xs tabular-nums" aria-live="polite">
        {revealed ?? <span className="text-muted-foreground">{customer.phone}</span>}
      </span>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon-xs"
            className="text-muted-foreground hover:text-foreground"
            onClick={revealed ? () => setRevealed(null) : onReveal}
            disabled={reveal.isPending}
            aria-label={revealed ? `Hide ${customer.full_name}'s number` : `Reveal ${customer.full_name}'s number`}
          >
            {reveal.isPending ? <Loader2Icon className="animate-spin" /> : revealed ? <EyeOffIcon /> : <EyeIcon />}
          </Button>
        </TooltipTrigger>
        <TooltipContent>{revealed ? "Hide number" : "Reveal number · access is logged"}</TooltipContent>
      </Tooltip>
    </span>
  )
}
