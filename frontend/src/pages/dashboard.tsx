import {
  ArrowDownRightIcon,
  ArrowUpRightIcon,
  BedDoubleIcon,
  BuildingIcon,
  UserPlusIcon,
  UsersIcon,
} from "lucide-react"
import { lazy, Suspense, useMemo, type ReactNode } from "react"
import { Link } from "react-router"
import { EmptyState, ErrorState } from "@/components/states"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { AccessCard, AccountSecurityCard } from "@/features/auth/account-cards"
import { useAuth } from "@/features/auth/auth"
import { RecentActivityCard } from "@/features/audit/recent-activity-card"
import { useCustomers, type Customer } from "@/features/customers/customers"
import { dayKey, floorOf, initials, parseServerDate, relativeTime } from "@/lib/format"
import { cn } from "@/lib/utils"
import { RoomBadge, ViewAllCustomersLink } from "@/pages/customers"

const CHART_DAYS = 14

// Recharts is the heaviest dependency: load the chart on its own so the tiles render first.
const GuestsChart = lazy(() => import("@/features/dashboard/guests-chart"))

function useDashboardStats(customers: Customer[] | undefined) {
  return useMemo(() => {
    if (!customers) return null

    const now = new Date()
    const dayMs = 86_400_000
    const dated = customers
      .map((c) => ({ c, date: parseServerDate(c.created_at) }))
      .filter((x): x is { c: Customer; date: Date } => x.date !== null)

    const thisWeek = dated.filter((x) => now.getTime() - x.date.getTime() < 7 * dayMs).length
    const lastWeek = dated.filter((x) => {
      const age = now.getTime() - x.date.getTime()
      return age >= 7 * dayMs && age < 14 * dayMs
    }).length

    const floors = new Map<number, number>()
    for (const c of customers) {
      const floor = floorOf(c.room_number)
      if (floor !== null) floors.set(floor, (floors.get(floor) ?? 0) + 1)
    }
    const busiest = [...floors.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0] ?? null

    // One bar per calendar day, oldest → today.
    const perDay = new Map<string, number>()
    for (const x of dated) perDay.set(dayKey(x.date), (perDay.get(dayKey(x.date)) ?? 0) + 1)
    const series = Array.from({ length: CHART_DAYS }, (_, i) => {
      const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (CHART_DAYS - 1 - i))
      return {
        key: dayKey(day),
        label: day.toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
        long: day.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }),
        guests: perDay.get(dayKey(day)) ?? 0,
      }
    })

    const recent = [...dated].sort((a, b) => b.date.getTime() - a.date.getTime()).slice(0, 5)

    return {
      total: customers.length,
      rooms: new Set(customers.map((c) => c.room_number.toUpperCase())).size,
      thisWeek,
      lastWeek,
      busiest,
      series,
      recent,
      hasDates: dated.length > 0,
    }
  }, [customers])
}

export function DashboardPage() {
  const { data: auth } = useAuth()
  const isAdmin = auth?.user?.role === "admin"
  const customers = useCustomers()
  const stats = useDashboardStats(customers.data)

  const greeting = (() => {
    const h = new Date().getHours()
    return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening"
  })()

  return (
    <div className="grid gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-widest text-gold-text uppercase">
            {isAdmin ? "Administrator" : "Front desk"}
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">
            {greeting}, {auth?.user?.username}
          </h1>
          <p className="mt-1 text-muted-foreground">Here's what's happening with guest records.</p>
        </div>
        {isAdmin && (
          <Button asChild size="lg" className="h-10 px-4">
            <Link to="/customers/new">
              <UserPlusIcon /> Add customer
            </Link>
          </Button>
        )}
      </div>

      {customers.isError ? (
        <ErrorState message={customers.error.message} onRetry={() => customers.refetch()} />
      ) : (
        <>
          {/* KPI row */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatTile icon={<UsersIcon />} label="Total guests" value={stats?.total} />
            <StatTile icon={<BedDoubleIcon />} label="Rooms occupied" value={stats?.rooms} />
            <StatTile
              icon={<UserPlusIcon />}
              label="New this week"
              value={stats?.hasDates ? stats.thisWeek : stats ? "—" : undefined}
              delta={stats?.hasDates ? <WeekDelta now={stats.thisWeek} before={stats.lastWeek} /> : undefined}
            />
            <StatTile
              icon={<BuildingIcon />}
              label="Busiest floor"
              value={stats ? (stats.busiest ? `Floor ${stats.busiest[0]}` : "—") : undefined}
              delta={
                stats?.busiest && (
                  <span className="text-muted-foreground">
                    {stats.busiest[1]} {stats.busiest[1] === 1 ? "guest" : "guests"}
                  </span>
                )
              }
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {/* Chart */}
            <Card className="shadow-sm lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-base">New guests per day</CardTitle>
                <CardDescription>Last {CHART_DAYS} days</CardDescription>
              </CardHeader>
              <CardContent>
                {!stats ? (
                  <Skeleton className="h-64 w-full" />
                ) : !stats.hasDates ? (
                  <EmptyState
                    icon={<UserPlusIcon />}
                    title="No dates recorded yet"
                    description="Run tools/migrate.php to start tracking when guests are added."
                  />
                ) : (
                  <Suspense fallback={<Skeleton className="h-64 w-full" />}>
                    <GuestsChart series={stats.series} />
                  </Suspense>
                )}
              </CardContent>
            </Card>

            {/* Recent guests */}
            <Card className="gap-0 shadow-sm">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <div>
                  <CardTitle className="text-base">Recently added</CardTitle>
                  <CardDescription>Latest guest records</CardDescription>
                </div>
                <ViewAllCustomersLink />
              </CardHeader>
              <CardContent className="px-2">
                {!stats ? (
                  <div className="grid gap-3 px-2 pt-2">
                    {Array.from({ length: 5 }, (_, i) => (
                      <Skeleton key={i} className="h-10 w-full" />
                    ))}
                  </div>
                ) : stats.recent.length === 0 ? (
                  <p className="px-2 py-8 text-center text-sm text-muted-foreground">No recent guests.</p>
                ) : (
                  <ul>
                    {stats.recent.map(({ c, date }) => (
                      <li key={c.id} className="flex items-center gap-3 rounded-lg px-2 py-2.5">
                        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground">
                          {initials(c.full_name)}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{c.full_name}</p>
                          <p className="text-xs text-muted-foreground">{relativeTime(date)}</p>
                        </div>
                        <RoomBadge room={c.room_number} />
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}

      {/* Security: what you can do, your sign-in history, and (admins) latest activity */}
      <div className={cn("grid gap-6", isAdmin ? "lg:grid-cols-3" : "lg:grid-cols-2")}>
        <AccessCard />
        <AccountSecurityCard />
        {isAdmin && <RecentActivityCard />}
      </div>
    </div>
  )
}

function StatTile({ icon, label, value, delta }: {
  icon: ReactNode
  label: string
  value: number | string | undefined
  delta?: ReactNode
}) {
  return (
    <Card className="gap-0 py-5 shadow-sm">
      <CardContent className="px-5">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-muted-foreground">{label}</p>
          <span className="grid size-8 place-items-center rounded-lg bg-gold/10 text-gold-text [&_svg]:size-4">{icon}</span>
        </div>
        {value === undefined ? (
          <Skeleton className="mt-3 h-8 w-20" />
        ) : (
          <p className="mt-2 text-3xl font-semibold tracking-tight">
            {typeof value === "number" ? value.toLocaleString("en") : value}
          </p>
        )}
        <div className="mt-1 h-5 text-xs">{delta}</div>
      </CardContent>
    </Card>
  )
}

function WeekDelta({ now, before }: { now: number; before: number }) {
  const diff = now - before
  if (diff === 0) return <span className="text-muted-foreground">Same as last week</span>
  const up = diff > 0
  const Icon = up ? ArrowUpRightIcon : ArrowDownRightIcon
  return (
    <span className="inline-flex items-center gap-1">
      <span className={cn("inline-flex items-center gap-0.5 font-medium", up ? "text-success" : "text-destructive")}>
        <Icon className="size-3.5" />
        {up ? "+" : "−"}
        {Math.abs(diff)}
      </span>
      <span className="text-muted-foreground">vs last week</span>
    </span>
  )
}
