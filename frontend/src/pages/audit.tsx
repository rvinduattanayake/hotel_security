import {
  ChevronLeftIcon,
  ChevronRightIcon,
  DownloadIcon,
  EyeIcon,
  FileClockIcon,
  LogInIcon,
  PencilIcon,
  SearchIcon,
  ShieldAlertIcon,
  XIcon,
} from "lucide-react"
import { useEffect, useState, type ReactNode } from "react"
import { useSearchParams } from "react-router"
import { EmptyState, ErrorState } from "@/components/states"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import {
  auditCsvUrl,
  useAuditLog,
  type AuditCategory,
  type AuditFilters,
  type AuditRange,
} from "@/features/audit/audit"
import { toneClasses, type Tone } from "@/features/audit/describe-event"
import { Timeline } from "@/features/audit/timeline"
import { cn } from "@/lib/utils"

const CATEGORIES: { value: AuditCategory; label: string }[] = [
  { value: "all", label: "All events" },
  { value: "auth", label: "Sign-ins & sign-outs" },
  { value: "failed", label: "Failed sign-ins" },
  { value: "changes", label: "Record changes" },
  { value: "reveals", label: "Phone reveals" },
]

const RANGES: { value: AuditRange; label: string }[] = [
  { value: "24h", label: "Last 24 hours" },
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "all", label: "All time" },
]

/** Filters live in the URL so a filtered view can be bookmarked or shared. */
function useAuditFilters() {
  const [params, setParams] = useSearchParams()
  const pick = <T extends string>(key: string, allowed: readonly T[], fallback: T): T =>
    (allowed as readonly string[]).includes(params.get(key) ?? "") ? (params.get(key) as T) : fallback

  const filters: AuditFilters = {
    page: Math.max(1, Number(params.get("page")) || 1),
    category: pick("category", CATEGORIES.map((c) => c.value), "all"),
    range: pick("range", RANGES.map((r) => r.value), "7d"),
    user: params.get("user") ?? "",
    q: params.get("q") ?? "",
  }

  const update = (changes: Partial<AuditFilters>) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        for (const [key, value] of Object.entries({ ...changes, page: changes.page ?? 1 })) {
          const isDefault = value === "" || value === 1 || (key === "category" && value === "all") || (key === "range" && value === "7d")
          if (isDefault) next.delete(key)
          else next.set(key, String(value))
        }
        return next
      },
      { replace: true },
    )

  return { filters, update }
}

export function AuditPage() {
  const { filters, update } = useAuditFilters()
  const audit = useAuditLog(filters)
  const data = audit.data

  // Debounce the free-text search so we don't query on every keystroke.
  const [search, setSearch] = useState(filters.q)
  useEffect(() => {
    const t = setTimeout(() => search !== filters.q && update({ q: search }), 300)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search])

  const pageCount = data ? Math.max(1, Math.ceil(data.total / data.page_size)) : 1
  const filtered = filters.category !== "all" || filters.user !== "" || filters.q !== "" || filters.range !== "7d"

  return (
    <div className="grid gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-widest text-gold-text uppercase">Security</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">Audit log</h1>
          <p className="mt-1 text-muted-foreground">Every sign-in, record change and phone-number reveal, newest first.</p>
        </div>
        <Button asChild variant="outline" size="lg" className="h-10 px-4">
          <a href={auditCsvUrl(filters)} download>
            <DownloadIcon /> Export CSV
          </a>
        </Button>
      </div>

      {/* Last 24 hours */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryTile icon={<LogInIcon />} tone="success" label="Sign-ins" value={data?.summary.sign_ins} />
        <SummaryTile icon={<ShieldAlertIcon />} tone="danger" label="Failed sign-ins" value={data?.summary.failed} />
        <SummaryTile icon={<PencilIcon />} tone="info" label="Record changes" value={data?.summary.changes} />
        <SummaryTile icon={<EyeIcon />} tone="warning" label="Phone reveals" value={data?.summary.reveals} />
      </div>

      <Card className="gap-0 py-0 shadow-sm">
        {/* Filters — one row above the list */}
        <div className="flex flex-col gap-3 border-b p-4 lg:flex-row lg:items-center">
          <div className="relative w-full lg:max-w-xs">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search guest, user or IP…"
              aria-label="Search audit log"
              className="h-9 pl-9 [&::-webkit-search-cancel-button]:hidden"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:flex">
            <Select value={filters.category} onValueChange={(v) => update({ category: v as AuditCategory })}>
              <SelectTrigger className="h-9 w-full lg:w-48" aria-label="Event type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CATEGORIES.map((c) => (
                  <SelectItem key={c.value} value={c.value}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={filters.user || "__all"} onValueChange={(v) => update({ user: v === "__all" ? "" : v })}>
              <SelectTrigger className="h-9 w-full lg:w-40" aria-label="User">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all">All users</SelectItem>
                {data?.users.map((u) => (
                  <SelectItem key={u} value={u}>
                    {u}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={filters.range} onValueChange={(v) => update({ range: v as AuditRange })}>
              <SelectTrigger className="h-9 w-full lg:w-40" aria-label="Time range">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {RANGES.map((r) => (
                  <SelectItem key={r.value} value={r.value}>
                    {r.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {filtered && (
            <Button
              variant="ghost"
              size="sm"
              className="self-start lg:ml-auto lg:self-center"
              onClick={() => {
                setSearch("")
                update({ category: "all", user: "", q: "", range: "7d" })
              }}
            >
              <XIcon /> Reset filters
            </Button>
          )}
        </div>

        <CardContent className={cn("px-0", audit.isFetching && audit.isPlaceholderData && "opacity-60 transition-opacity")}>
          {audit.isError ? (
            <div className="p-6">
              <ErrorState message={audit.error.message} onRetry={() => audit.refetch()} />
            </div>
          ) : !data ? (
            <div className="grid gap-4 p-6">
              {Array.from({ length: 6 }, (_, i) => (
                <div key={i} className="flex items-center gap-3">
                  <Skeleton className="size-8 rounded-full" />
                  <Skeleton className="h-4 flex-1" />
                </div>
              ))}
            </div>
          ) : data.items.length === 0 ? (
            <EmptyState
              icon={<FileClockIcon />}
              title="No events"
              description={filtered ? "Nothing matches these filters." : "Activity will appear here as staff use the system."}
            />
          ) : (
            <Timeline events={data.items} />
          )}
        </CardContent>

        {data && data.total > 0 && (
          <div className="flex items-center justify-between gap-3 border-t px-4 py-3 text-sm text-muted-foreground sm:px-6">
            <p>
              <span className="font-medium text-foreground">{data.total.toLocaleString("en")}</span>{" "}
              {data.total === 1 ? "event" : "events"}
            </p>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="icon-sm"
                onClick={() => update({ ...filters, page: filters.page - 1 })}
                disabled={filters.page <= 1}
                aria-label="Previous page"
              >
                <ChevronLeftIcon />
              </Button>
              <span className="px-2 tabular-nums">
                {Math.min(filters.page, pageCount)} / {pageCount}
              </span>
              <Button
                variant="outline"
                size="icon-sm"
                onClick={() => update({ ...filters, page: filters.page + 1 })}
                disabled={filters.page >= pageCount}
                aria-label="Next page"
              >
                <ChevronRightIcon />
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  )
}

function SummaryTile({ icon, tone, label, value }: { icon: ReactNode; tone: Tone; label: string; value: number | undefined }) {
  return (
    <Card className="gap-0 py-4 shadow-sm">
      <CardContent className="flex items-center gap-4 px-5">
        <span className={cn("grid size-10 shrink-0 place-items-center rounded-lg [&_svg]:size-5", toneClasses[tone])}>{icon}</span>
        <div>
          <p className="text-sm text-muted-foreground">
            {label} <span className="text-xs">· 24h</span>
          </p>
          {value === undefined ? (
            <Skeleton className="mt-1 h-7 w-10" />
          ) : (
            <p className="text-2xl font-semibold tracking-tight">{value.toLocaleString("en")}</p>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
