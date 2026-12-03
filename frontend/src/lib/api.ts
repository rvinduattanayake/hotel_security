/**
 * Tiny client for the plain-PHP JSON API in /hotel_security/api/.
 *
 * - Sends the session cookie (same origin).
 * - Attaches the CSRF token to every state-changing request.
 * - Turns `{ error, fields }` responses into an ApiError.
 */

export const API_BASE = "/hotel_security/api"

let csrfToken: string | null = null

/** Time of the last request the server saw — each one counts as session activity. */
let lastServerContact = Date.now()
export const getLastServerContact = () => lastServerContact

export function setCsrfToken(token: string | null) {
  csrfToken = token
}

export class ApiError extends Error {
  status: number
  fields?: Record<string, string>

  constructor(message: string, status: number, fields?: Record<string, string>) {
    super(message)
    this.name = "ApiError"
    this.status = status
    this.fields = fields
  }
}

type Method = "GET" | "POST" | "PUT" | "DELETE"

export async function api<T>(path: string, options: { method?: Method; body?: unknown } = {}): Promise<T> {
  const method = options.method ?? "GET"
  const headers: Record<string, string> = { Accept: "application/json" }

  if (options.body !== undefined) headers["Content-Type"] = "application/json"
  if (method !== "GET" && csrfToken) headers["X-CSRF-Token"] = csrfToken

  let response: Response
  try {
    response = await fetch(`${API_BASE}/${path}`, {
      method,
      headers,
      credentials: "same-origin",
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    })
  } catch {
    throw new ApiError("Can't reach the server. Is Apache running?", 0)
  }
  lastServerContact = Date.now()

  let json: { data?: T; error?: string; fields?: Record<string, string> } | null = null
  try {
    json = await response.json()
  } catch {
    // non-JSON body (e.g. PHP fatal error page)
  }

  if (!response.ok || !json) {
    throw new ApiError(json?.error ?? `Request failed (${response.status})`, response.status, json?.fields)
  }

  return json.data as T
}
