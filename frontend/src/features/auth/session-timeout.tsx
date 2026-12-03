import { TimerIcon } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { getLastServerContact } from "@/lib/api"
import { pingSession } from "./auth"

const ACTIVITY_EVENTS = ["pointerdown", "keydown", "wheel", "touchstart", "mousemove"] as const

/**
 * Idle sign-out, in step with the server's limit:
 *  - while the user is active, ping the server so its idle clock resets;
 *  - after a quiet spell, show a countdown dialog ("Stay signed in" / "Sign out");
 *  - when the countdown ends, sign out (before the server would expire the session).
 *
 * For the default 15-minute limit: warning at 13:30 idle, 60-second countdown,
 * sign-out at 14:30 — 30 seconds before the server's own cut-off.
 */
export function SessionTimeout({ idleTimeout, onTimeout, onSignOut }: {
  idleTimeout: number // seconds
  onTimeout: () => void
  onSignOut: () => void
}) {
  const countdown = Math.min(60, Math.floor(idleTimeout / 4))
  const margin = Math.min(30, Math.floor(idleTimeout / 4))
  const warnAfter = (idleTimeout - countdown - margin) * 1000
  const pingEvery = Math.min(60, Math.floor(idleTimeout / 4)) * 1000

  const lastActivity = useRef(Date.now())
  const pinging = useRef(false)
  const [warning, setWarning] = useState(false)
  const [remaining, setRemaining] = useState(countdown)

  // Track activity (ignored while the warning is up — only the buttons count then).
  useEffect(() => {
    const onActivity = () => {
      if (warning) return
      lastActivity.current = Date.now()
      if (!pinging.current && Date.now() - getLastServerContact() > pingEvery) {
        pinging.current = true
        pingSession().catch(() => {}).finally(() => (pinging.current = false))
      }
    }
    for (const e of ACTIVITY_EVENTS) window.addEventListener(e, onActivity, { passive: true })
    return () => {
      for (const e of ACTIVITY_EVENTS) window.removeEventListener(e, onActivity)
    }
  }, [warning, pingEvery])

  // Check once a second whether it's time to warn / sign out.
  useEffect(() => {
    const timer = setInterval(() => {
      const idleFor = Date.now() - lastActivity.current
      if (!warning && idleFor >= warnAfter) {
        setWarning(true)
      }
      if (warning) {
        const left = Math.max(0, Math.ceil((warnAfter + countdown * 1000 - idleFor) / 1000))
        setRemaining(left)
        if (left === 0) {
          clearInterval(timer)
          onTimeout()
        }
      }
    }, 1000)
    return () => clearInterval(timer)
  }, [warning, warnAfter, countdown, onTimeout])

  const staySignedIn = () => {
    lastActivity.current = Date.now()
    setWarning(false)
    setRemaining(countdown)
    pingSession().catch(() => {})
  }

  return (
    <AlertDialog open={warning}>
      <AlertDialogContent onEscapeKeyDown={(e) => e.preventDefault()}>
        <AlertDialogHeader>
          <AlertDialogMedia className="bg-warning/10 text-warning">
            <TimerIcon />
          </AlertDialogMedia>
          <AlertDialogTitle>Are you still there?</AlertDialogTitle>
          <AlertDialogDescription>
            For security, you'll be signed out in{" "}
            <strong className="font-semibold text-foreground tabular-nums" aria-live="polite">
              {remaining} {remaining === 1 ? "second" : "seconds"}
            </strong>{" "}
            due to inactivity.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={onSignOut}>Sign out</AlertDialogCancel>
          <AlertDialogAction onClick={staySignedIn}>Stay signed in</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
