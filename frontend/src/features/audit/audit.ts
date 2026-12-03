import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { API_BASE, api } from "@/lib/api"

export type AuditAction =
  | "auth.login"
  | "auth.logout"
  | "auth.timeout"
  | "auth.failed"
  | "customer.create"
  | "customer.update"
  | "customer.delete"
  | "phone.reveal"
  | "audit.export"

export type AuditEvent = {
  id: number
  username: string | null
  action: AuditAction | string
  customer_id: number | null
  customer_exists: boolean
  details: string | null
  ip: string | null
  created_at: string
}

export type AuditPage = {
  items: AuditEvent[]
  total: number
  page: number
  page_size: number
  users: string[]
  summary: { sign_ins: number; failed: number; changes: number; reveals: number }
}

export type AuditCategory = "all" | "auth" | "failed" | "changes" | "reveals"
export type AuditRange = "24h" | "7d" | "30d" | "all"

export type AuditFilters = {
  page: number
  category: AuditCategory
  range: AuditRange
  user: string
  q: string
}

function toQuery(filters: Partial<AuditFilters>) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== "" && value !== "all" && !(key === "page" && value === 1)) {
      params.set(key, String(value))
    }
  }
  // "all" is meaningful for range (the API defaults to 7d)
  if (filters.range === "all") params.set("range", "all")
  return params.toString()
}

export function useAuditLog(filters: AuditFilters) {
  return useQuery({
    queryKey: ["audit", filters],
    queryFn: () => api<AuditPage>(`audit.php?${toQuery(filters)}`),
    placeholderData: keepPreviousData,
  })
}

/** The latest few events, for the dashboard. */
export function useRecentActivity(enabled: boolean) {
  return useQuery({
    queryKey: ["audit", "recent"],
    queryFn: () => api<AuditPage>("audit.php?range=all"),
    enabled,
    select: (data) => data.items.slice(0, 6),
  })
}

export function auditCsvUrl(filters: AuditFilters) {
  const { page: _page, ...rest } = filters
  const query = toQuery(rest)
  return `${API_BASE}/audit.php?${query}${query ? "&" : ""}format=csv`
}
