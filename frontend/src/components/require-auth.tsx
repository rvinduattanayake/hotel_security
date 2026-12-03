import type { ReactNode } from "react"
import { Navigate, useLocation } from "react-router"
import { Loader2Icon } from "lucide-react"
import { useAuth, wasExplicitSignOut, type Role } from "@/features/auth/auth"
import { ErrorState } from "@/components/states"

/**
 * Route guard. The server enforces every permission itself — this only keeps
 * people from landing on screens they can't use.
 */
export function RequireAuth({ roles, children }: { roles?: Role[]; children: ReactNode }) {
  const { data, isPending, isError, error, refetch } = useAuth()
  const location = useLocation()

  if (isPending) {
    return (
      <div className="grid min-h-svh place-items-center text-muted-foreground">
        <Loader2Icon className="size-6 animate-spin" aria-label="Loading" />
      </div>
    )
  }

  if (isError) {
    return (
      <div className="mx-auto max-w-md px-4 py-24">
        <ErrorState message={error.message} onRetry={() => refetch()} />
      </div>
    )
  }

  if (!data.user) {
    // After an explicit sign-out, don't remember the page for the next user.
    const state = wasExplicitSignOut() ? undefined : { from: location.pathname + location.search }
    return <Navigate to="/login" replace state={state} />
  }

  if (roles && !roles.includes(data.user.role)) {
    return <Navigate to="/" replace />
  }

  return children
}
