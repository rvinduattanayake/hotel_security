import { ChevronRightIcon } from "lucide-react"
import { Link } from "react-router"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Timeline } from "./timeline"
import { useRecentActivity } from "./audit"

/** Admin dashboard: the latest few audit events, linking to the full log. */
export function RecentActivityCard() {
  const recent = useRecentActivity(true)

  return (
    <Card className="gap-0 shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <div>
          <CardTitle className="text-base">Recent activity</CardTitle>
          <CardDescription>From the audit log</CardDescription>
        </div>
        <Button asChild variant="ghost" size="sm">
          <Link to="/audit">
            View log <ChevronRightIcon />
          </Link>
        </Button>
      </CardHeader>
      <CardContent className="px-2">
        {recent.isPending ? (
          <div className="grid gap-3 px-4">
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={i} className="h-9 w-full" />
            ))}
          </div>
        ) : recent.isError ? (
          <p className="px-4 py-6 text-sm text-muted-foreground">{recent.error.message}</p>
        ) : recent.data.length === 0 ? (
          <p className="px-4 py-6 text-center text-sm text-muted-foreground">No activity yet.</p>
        ) : (
          <Timeline events={recent.data} compact />
        )}
      </CardContent>
    </Card>
  )
}
