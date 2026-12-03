import {
  DownloadIcon,
  EyeIcon,
  LogInIcon,
  LogOutIcon,
  PencilIcon,
  ShieldAlertIcon,
  TimerOffIcon,
  Trash2Icon,
  UserPlusIcon,
  type LucideIcon,
} from "lucide-react"
import type { ReactNode } from "react"
import type { AuditEvent } from "./audit"

/** Visual tone. Meaning is always carried by the icon + sentence too, never colour alone. */
export type Tone = "neutral" | "info" | "success" | "warning" | "danger"

export const toneClasses: Record<Tone, string> = {
  neutral: "bg-muted text-muted-foreground",
  info: "bg-info/10 text-info",
  success: "bg-success/10 text-success",
  warning: "bg-warning/10 text-warning",
  danger: "bg-destructive/10 text-destructive",
}

type Described = { icon: LucideIcon; tone: Tone; label: string; sentence: ReactNode }

/** Turns a raw audit row into an icon, a short label and a readable sentence. */
export function describeEvent(e: AuditEvent, customer: (name: ReactNode) => ReactNode = (n) => n): Described {
  const who = <strong className="font-semibold text-foreground">{e.username ?? "Unknown user"}</strong>
  const subject = customer(<span className="font-medium text-foreground">{e.details ?? `customer #${e.customer_id}`}</span>)

  switch (e.action) {
    case "auth.login":
      return { icon: LogInIcon, tone: "success", label: "Sign-in", sentence: <>{who} signed in</> }
    case "auth.logout":
      return {
        icon: LogOutIcon,
        tone: "neutral",
        label: "Sign-out",
        sentence: e.details === "idle" ? <>{who} was signed out after inactivity</> : <>{who} signed out</>,
      }
    case "auth.timeout":
      return { icon: TimerOffIcon, tone: "neutral", label: "Session expired", sentence: <>{who}'s session expired</> }
    case "auth.failed":
      return {
        icon: ShieldAlertIcon,
        tone: "danger",
        label: "Failed sign-in",
        sentence: (
          <>
            Failed sign-in attempt as <strong className="font-semibold text-foreground">{e.username}</strong>
          </>
        ),
      }
    case "customer.create":
      return { icon: UserPlusIcon, tone: "info", label: "Added", sentence: <>{who} added {subject}</> }
    case "customer.update":
      return { icon: PencilIcon, tone: "info", label: "Edited", sentence: <>{who} edited {subject}</> }
    case "customer.delete":
      return { icon: Trash2Icon, tone: "danger", label: "Deleted", sentence: <>{who} deleted {subject}</> }
    case "phone.reveal":
      return {
        icon: EyeIcon,
        tone: "warning",
        label: "Phone revealed",
        sentence: <>{who} viewed the phone number of {subject}</>,
      }
    case "audit.export":
      return { icon: DownloadIcon, tone: "neutral", label: "Export", sentence: <>{who} exported the audit log</> }
    default:
      return { icon: ShieldAlertIcon, tone: "neutral", label: e.action, sentence: <>{who} — {e.action}</> }
  }
}
