import { CircleAlertIcon, RotateCwIcon } from "lucide-react"
import { isRouteErrorResponse, useRouteError } from "react-router"
import { Button } from "@/components/ui/button"

/**
 * Friendly crash screen instead of React Router's developer error page.
 * The most common real-world cause is a stale tab after a new build
 * (an old code-split chunk no longer exists) — a reload fixes it.
 */
export function RouteError() {
  const error = useRouteError()
  const message = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : error instanceof Error
      ? error.message
      : "Unknown error"
  const staleBuild = /dynamically imported module|Importing a module script failed|Failed to fetch/i.test(message)

  return (
    <div className="grid min-h-svh place-items-center bg-background px-4">
      <div role="alert" className="flex max-w-md flex-col items-center gap-4 text-center">
        <span className="grid size-14 place-items-center rounded-full bg-destructive/10 text-destructive">
          <CircleAlertIcon className="size-7" />
        </span>
        <div>
          <h1 className="text-xl font-bold tracking-tight">
            {staleBuild ? "A new version is available" : "Something went wrong"}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {staleBuild
              ? "The app was updated while this tab was open. Reload to continue."
              : "The page hit an unexpected error. Reloading usually fixes it; your data is safe."}
          </p>
          {!staleBuild && <p className="mt-3 font-mono text-xs break-all text-muted-foreground/80">{message}</p>}
        </div>
        <Button onClick={() => window.location.reload()}>
          <RotateCwIcon /> Reload
        </Button>
      </div>
    </div>
  )
}
