import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { z } from "zod"
import { api } from "@/lib/api"

// Our Content-Security-Policy forbids eval. Tell zod not to probe for it with
// `new Function` (that probe is what triggered CSP violation reports).
z.config({ jitless: true })

export type Customer = {
  id: number
  full_name: string
  email: string
  /**
   * Admins: decrypted number. Receptionists: masked ("•••• •••• 4567") —
   * the full number only comes from the audited reveal endpoint.
   * null if the stored value couldn't be decrypted.
   */
  phone: string | null
  phone_masked: boolean
  room_number: string
  /** "YYYY-MM-DD HH:MM:SS" (null before tools/migrate.php has run) */
  created_at: string | null
}

/** Mirrors the server-side validation in api/customers.php. */
export const customerSchema = z.object({
  full_name: z.string().trim().min(1, "Enter a name.").max(120, "Keep it under 120 characters."),
  email: z.string().trim().pipe(z.email("Enter a valid email address.")),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9 ()-]{6,20}$/, "Enter a valid phone number (digits, spaces, + - ( ))."),
  room_number: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9-]{1,10}$/, "Up to 10 letters, digits or -."),
})

export type CustomerInput = z.infer<typeof customerSchema>

const listKey = ["customers"] as const
const itemKey = (id: number) => ["customers", id] as const

/** Shared by useCustomers() and the early prefetch in main.tsx. */
export const customersQuery = queryOptions({
  queryKey: listKey,
  queryFn: () => api<Customer[]>("customers.php"),
})

export function useCustomers() {
  return useQuery(customersQuery)
}

export function useCustomer(id: number) {
  return useQuery({
    queryKey: itemKey(id),
    queryFn: () => api<Customer>(`customers.php?id=${id}`),
    enabled: Number.isFinite(id) && id > 0,
  })
}

export function useCreateCustomer() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CustomerInput) => api<Customer>("customers.php", { method: "POST", body: input }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: listKey }),
  })
}

export function useUpdateCustomer(id: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CustomerInput) =>
      api<Customer>(`customers.php?id=${id}`, { method: "PUT", body: input }),
    onSuccess: (customer) => {
      queryClient.setQueryData(itemKey(id), customer)
      return queryClient.invalidateQueries({ queryKey: listKey })
    },
  })
}

export function useDeleteCustomer() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => api<{ deleted: number }>(`customers.php?id=${id}`, { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: listKey }),
  })
}

/** Fetches one full phone number. Every call is written to the audit log server-side. */
export function useRevealPhone() {
  return useMutation({
    mutationFn: (id: number) =>
      api<{ id: number; phone: string | null }>(`customers.php?id=${id}&action=reveal`, { method: "POST" }),
  })
}
