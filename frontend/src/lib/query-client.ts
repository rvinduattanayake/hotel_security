import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query"
import { authKey, setSignOutReason } from "@/features/auth/auth"
import { ApiError } from "@/lib/api"

/**
 * Session handling for every request:
 *  401 → session ended: re-check auth, which sends the user to /login.
 *  419 → CSRF token stale: refresh it (the user can simply retry).
 */
function handleApiError(error: Error) {
  if (!(error instanceof ApiError)) return
  if (error.status === 401 || error.status === 419) {
    if (error.status === 401 && /inactivity/i.test(error.message)) setSignOutReason("expired")
    queryClient.invalidateQueries({ queryKey: authKey })
  }
}

export const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: handleApiError }),
  mutationCache: new MutationCache({ onError: handleApiError }),
  defaultOptions: {
    queries: {
      retry: (count, error) => !(error instanceof ApiError && error.status >= 400 && error.status < 500) && count < 2,
      refetchOnWindowFocus: true,
    },
  },
})
