import { Link } from "react-router"
import { dayKey, formatDate, parseServerDate } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { AuditEvent } from "./audit"
import { describeEvent, toneClasses } from "./describe-event"

/** Events grouped under day headings, as a vertical timeline. */
export function Timeline({ events, compact = false }: { events: AuditEvent[]; compact?: boolean }) {
  const today = dayKey(new Date())
  const yesterday = dayKey(new Date(Date.now() - 86_400_000))

  const groups: { key: string; label: string; events: AuditEvent[] }[] = []
  for (const e of events) {
    const date = parseServerDate(e.created_at)
    const key = date ? dayKey(date) : "unknown"
    let group = groups[groups.length - 1]
    if (!group || group.key !== key) {
      const label = key === today ? "Today" : key === yesterday ? "Yesterday" : formatDate(date)
      group = { key, label, events: [] }
      groups.push(group)
    }
    group.events.push(e)
  }

  return (
    <div className={cn(compact ? "py-1" : "py-2")}>
      {groups.map((g) => (
        <section key={g.key} aria-label={g.label}>
          {!compact && (
            <h2 className="sticky top-14 z-[1] bg-card/95 px-6 py-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase backdrop-blur">
              {g.label}
            </h2>
          )}
          <ol className={cn("relative", compact ? "px-4" : "px-6")}>
            {g.events.map((e, i) => (
              <TimelineItem key={e.id} event={e} last={i === g.events.length - 1} compact={compact} />
            ))}
          </ol>
        </section>
      ))}
    </div>
  )
}

function TimelineItem({ event, last, compact }: { event: AuditEvent; last: boolean; compact: boolean }) {
  const date = parseServerDate(event.created_at)
  const { icon: Icon, tone, label, sentence } = describeEvent(event, (name) =>
    event.customer_exists && event.customer_id ? (
      <Link to={`/customers/${event.customer_id}/edit`} className="underline decoration-border underline-offset-2 hover:decoration-foreground">
        {name}
      </Link>
    ) : (
      name
    ),
  )

  return (
    <li className="relative flex gap-3 pb-4 last:pb-2">
      {/* connector line */}
      {!last && <span aria-hidden className="absolute top-9 bottom-0 left-4 w-px -translate-x-1/2 bg-border" />}
      <span className={cn("relative grid size-8 shrink-0 place-items-center rounded-full ring-4 ring-card [&_svg]:size-4", toneClasses[tone])}>
        <Icon />
      </span>
      <div className="min-w-0 flex-1 pt-1">
        <p className="text-sm text-muted-foreground">
          <span className="sr-only">{label}: </span>
          {sentence}
        </p>
        <p className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-muted-foreground">
          <time dateTime={date?.toISOString()}>
            {compact && date ? `${formatDate(date)}, ` : ""}
            {date?.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) ?? event.created_at}
          </time>
          {event.ip && !compact && <span className="font-mono">{event.ip}</span>}
        </p>
      </div>
    </li>
  )
}
