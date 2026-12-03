import { CheckIcon, ClockIcon, LogInIcon, MinusIcon, ShieldAlertIcon, ShieldCheckIcon, TimerIcon } from "lucide-react"
import type { ReactNode } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { formatDateTime, parseServerDate, relativeTime } from "@/lib/format"
import { cn } from "@/lib/utils"
import { permissions, roleLabel, useAuth, type Role } from "./auth"

export function RoleBadge({ role, className }: { role: Role; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium",
        role === "admin" ? "border-gold/40 bg-gold/10 text-gold-text" : "border-info/30 bg-info/10 text-info",
        className,
      )}
    >
      <ShieldCheckIcon className="size-3" />
      {roleLabel[role]}
    </span>
  )
}

/** What the signed-in role can and can't do (mirrors the server-side checks). */
export function AccessCard() {
  const { data } = useAuth()
  const role = data?.user?.role
  if (!role) return null

  return (
    <Card className="shadow-sm">
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-base">Your access</CardTitle>
          <RoleBadge role={role} />
        </div>
        <CardDescription>Permissions are enforced by the server.</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="grid gap-3">
          {permissions.map((p) => {
            const allowed = p.roles.includes(role)
            const detail = p.detail?.[role]
            return (
              <li key={p.label} className="flex items-start gap-3 text-sm">
                <span
                  className={cn(
                    "mt-0.5 grid size-5 shrink-0 place-items-center rounded-full",
                    allowed ? (detail ? "bg-warning/15 text-warning" : "bg-success/15 text-success") : "bg-muted text-muted-foreground",
                  )}
                >
                  {allowed ? <CheckIcon className="size-3" /> : <MinusIcon className="size-3" />}
                </span>
                <span className={cn(!allowed && "text-muted-foreground line-through decoration-muted-foreground/40")}>
                  {p.label}
                  <span className="sr-only">{allowed ? " — allowed" : " — not allowed"}</span>
                  {detail && <span className="block text-xs text-muted-foreground">{detail}</span>}
                </span>
              </li>
            )
          })}
        </ul>
      </CardContent>
    </Card>
  )
}

/** Sign-in history and session rules for the current user. */
export function AccountSecurityCard() {
  const { data } = useAuth()
  const session = data?.session
  if (!session) return null

  const previous = parseServerDate(session.previous_login?.at)
  const signedIn = parseServerDate(session.signed_in_at)
  const failed = session.failed_attempts

  return (
    <Card className="shadow-sm">
      <CardHeader>
        <CardTitle className="text-base">Account security</CardTitle>
        <CardDescription>Your recent sign-in activity.</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        {failed > 0 && (
          <div role="alert" className="flex gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm">
            <ShieldAlertIcon className="mt-0.5 size-4 shrink-0 text-destructive" />
            <p>
              <strong className="font-semibold">
                {failed} failed sign-in {failed === 1 ? "attempt" : "attempts"}
              </strong>{" "}
              on your account since your last visit. If this wasn't you, tell an administrator.
            </p>
          </div>
        )}

        <dl className="grid gap-3 text-sm">
          <Row icon={<LogInIcon />} label="Signed in">
            <span title={formatDateTime(signedIn)}>{relativeTime(signedIn)}</span>
          </Row>
          <Row icon={<ClockIcon />} label="Previous sign-in">
            {previous ? (
              <span title={formatDateTime(previous)}>
                {formatDateTime(previous)}
                {session.previous_login?.ip && (
                  <span className="block font-mono text-xs text-muted-foreground">from {session.previous_login.ip}</span>
                )}
              </span>
            ) : (
              <span className="text-muted-foreground">This is your first recorded sign-in</span>
            )}
          </Row>
          <Row icon={<TimerIcon />} label="Auto sign-out">
            After {Math.round(session.idle_timeout / 60)} minutes of inactivity
          </Row>
        </dl>
      </CardContent>
    </Card>
  )
}

/** One term/description pair. Valid <dl> markup: div > (dt, dd), icon inside the term. */
function Row({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="relative min-w-0 pl-7">
      <dt className="text-xs text-muted-foreground">
        <span aria-hidden className="absolute top-0.5 left-0 text-muted-foreground [&_svg]:size-4">
          {icon}
        </span>
        {label}
      </dt>
      <dd className="font-medium">{children}</dd>
    </div>
  )
}
