/** Server timestamps are "YYYY-MM-DD HH:MM:SS" in the hotel's local time. */
export function parseServerDate(value: string | null | undefined): Date | null {
  if (!value) return null
  const date = new Date(value.replace(" ", "T"))
  return Number.isNaN(date.getTime()) ? null : date
}

const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" })

export function relativeTime(date: Date | null, now = new Date()): string {
  if (!date) return "—"
  const seconds = Math.round((date.getTime() - now.getTime()) / 1000)
  const abs = Math.abs(seconds)

  if (abs < 60) return "just now"
  if (abs < 3600) return rtf.format(Math.round(seconds / 60), "minute")
  if (abs < 86400) return rtf.format(Math.round(seconds / 3600), "hour")
  if (abs < 86400 * 30) return rtf.format(Math.round(seconds / 86400), "day")
  return formatDate(date)
}

export function formatDate(date: Date | null): string {
  if (!date) return "—"
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
}

export function formatDateTime(date: Date | null): string {
  if (!date) return "—"
  return date.toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })
}

/** Local calendar day key, e.g. "2026-12-04". */
export function dayKey(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, "0")
  const d = String(date.getDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/)
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase()
}

/** Floor from a room number like "312" → 3. Non-numeric rooms (e.g. "PH-2") → null. */
export function floorOf(room: string): number | null {
  return /^\d{3,4}$/.test(room) ? Math.floor(Number(room) / 100) : null
}
