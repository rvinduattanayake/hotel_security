import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { api, setCsrfToken } from "@/lib/api"

export type Role = "admin" | "receptionist"

export type User = {
  id: number
  username: string
  role: Role
}

export type SessionInfo = {
  /** Seconds of inactivity before the server ends the session. */
  idle_timeout: number
  signed_in_at: string | null
  previous_login: { at: string; ip: string | null } | null
  /** Failed sign-in attempts on this username since the previous successful sign-in. */
  failed_attempts: number
}

type AuthState = {
  user: User | null
  csrf: string
  session: SessionInfo | null
}

export const authKey = ["auth"] as const

/** Shared by useAuth() and the early start in main.tsx (same cache entry). */
export const authQuery = queryOptions({
  queryKey: authKey,
  queryFn: async () => {
    const state = await api<AuthState>("auth.php")
    setCsrfToken(state.csrf)
    return state
  },
  staleTime: Infinity,
  retry: false,
})

/** Current session. `data.user` is null when signed out. */
export function useAuth() {
  return useQuery(authQuery)
}

// ---- Why the user was signed out (shown once on the login screen) ----

export type SignOutReason = "idle" | "expired"
const REASON_KEY = "signout_reason"

export function setSignOutReason(reason: SignOutReason) {
  try {
    sessionStorage.setItem(REASON_KEY, reason)
  } catch {
    // storage blocked — the notice is a nicety
  }
}

export function takeSignOutReason(): SignOutReason | null {
  try {
    const value = sessionStorage.getItem(REASON_KEY)
    sessionStorage.removeItem(REASON_KEY)
    return value === "idle" || value === "expired" ? value : null
  } catch {
    return null
  }
}

/**
 * True between an explicit sign-out and the next sign-in. The route guard uses it
 * so the next person at a shared desk starts on the dashboard instead of being
 * "returned" to the previous user's page. (Expired sessions still return there.)
 */
let explicitSignOut = false
export const wasExplicitSignOut = () => explicitSignOut
export const clearExplicitSignOut = () => {
  explicitSignOut = false
}

export function useLogin() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (credentials: { username: string; password: string }) =>
      api<AuthState>("auth.php", { method: "POST", body: credentials }),
    onSuccess: (state) => {
      clearExplicitSignOut()
      setCsrfToken(state.csrf)
      queryClient.setQueryData(authKey, state)
    },
  })
}

export function useLogout() {
  const queryClient = useQueryClient()

  return useMutation({
    onMutate: (reason?: SignOutReason) => {
      explicitSignOut = true
      if (reason) setSignOutReason(reason)
    },
    mutationFn: (reason?: SignOutReason) =>
      api<{ user: null }>(reason === "idle" ? "auth.php?reason=idle" : "auth.php", { method: "DELETE" }),
    onSettled: async () => {
      setCsrfToken(null)
      queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== authKey[0] })
      await queryClient.invalidateQueries({ queryKey: authKey })
    },
  })
}

/** Keeps the server session alive while the user is active. */
export function pingSession() {
  return api<{ idle_timeout: number }>("auth.php?action=ping", { method: "POST" })
}

export const roleLabel: Record<Role, string> = {
  admin: "Administrator",
  receptionist: "Receptionist",
}

/** What each role can do — mirrors the checks in api/*.php. Shown on the dashboard. */
export const permissions: { label: string; detail?: Partial<Record<Role, string>>; roles: Role[] }[] = [
  { label: "View customer records", roles: ["admin", "receptionist"] },
  {
    label: "See full phone numbers",
    roles: ["admin", "receptionist"],
    detail: { receptionist: "Masked — each reveal is logged" },
  },
  { label: "Add and edit customers", roles: ["admin"] },
  { label: "Delete customers", roles: ["admin"] },
  { label: "View and export the audit log", roles: ["admin"] },
]
