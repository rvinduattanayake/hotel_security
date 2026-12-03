import { useMemo } from "react"
import { useSearchParams } from "react-router"
import type { Customer } from "./customers"

export type SortKey = "id" | "full_name" | "room_number" | "created_at"
export type SortDir = "asc" | "desc"

export const PAGE_SIZE = 10

const SORT_KEYS: SortKey[] = ["id", "full_name", "room_number", "created_at"]

/**
 * Search / sort / pagination for the customer list, kept in the URL
 * (?q=&sort=&dir=&page=) so views are shareable and survive the edit sheet.
 */
export function useCustomerList(customers: Customer[] | undefined) {
  const [params, setParams] = useSearchParams()

  const q = params.get("q") ?? ""
  const sort = (SORT_KEYS as string[]).includes(params.get("sort") ?? "") ? (params.get("sort") as SortKey) : "created_at"
  const dir: SortDir = params.get("dir") === "asc" ? "asc" : "desc"
  const requestedPage = Math.max(1, Number(params.get("page")) || 1)

  const update = (changes: Record<string, string | null>) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        for (const [key, value] of Object.entries(changes)) {
          if (value === null || value === "") next.delete(key)
          else next.set(key, value)
        }
        return next
      },
      { replace: true },
    )

  const filtered = useMemo(() => {
    if (!customers) return []
    const needle = q.trim().toLowerCase()
    if (!needle) return customers
    return customers.filter((c) =>
      [c.full_name, c.email, c.room_number, `#${c.id}`, c.phone_masked ? "" : (c.phone ?? "")]
        .some((field) => field.toLowerCase().includes(needle)),
    )
  }, [customers, q])

  const sorted = useMemo(() => {
    const factor = dir === "asc" ? 1 : -1
    const collator = new Intl.Collator("en", { numeric: true, sensitivity: "base" })
    return [...filtered].sort((a, b) => {
      let result: number
      if (sort === "id") result = a.id - b.id
      else if (sort === "created_at") result = (a.created_at ?? "").localeCompare(b.created_at ?? "") || a.id - b.id
      else result = collator.compare(a[sort], b[sort])
      return result * factor
    })
  }, [filtered, sort, dir])

  const pageCount = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE))
  const page = Math.min(requestedPage, pageCount)
  const rows = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  return {
    q,
    sort,
    dir,
    page,
    pageCount,
    rows,
    total: customers?.length ?? 0,
    matched: sorted.length,
    from: sorted.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1,
    to: Math.min(page * PAGE_SIZE, sorted.length),
    setQuery: (value: string) => update({ q: value, page: null }),
    setPage: (value: number) => update({ page: value > 1 ? String(value) : null }),
    toggleSort: (key: SortKey) =>
      update({
        sort: key,
        // First click: A→Z for text, newest/highest first for dates & ids.
        dir: sort === key ? (dir === "asc" ? "desc" : "asc") : key === "full_name" || key === "room_number" ? "asc" : "desc",
        page: null,
      }),
  }
}
