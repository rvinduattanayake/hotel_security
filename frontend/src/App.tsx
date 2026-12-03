import { QueryClientProvider } from "@tanstack/react-query"
import { createBrowserRouter, RouterProvider } from "react-router"
import { RequireAuth } from "@/components/require-auth"
import { RouteError } from "@/components/route-error"
import { Toaster } from "@/components/ui/sonner"
import { queryClient } from "@/lib/query-client"
import { ThemeProvider } from "@/lib/theme"
import { LoginPage } from "@/pages/login"
import { NotFoundPage } from "@/pages/not-found"
import { Loader2Icon } from "lucide-react"

function PageLoader() {
  return (
    <div className="grid min-h-svh place-items-center text-muted-foreground">
      <Loader2Icon className="size-6 animate-spin" aria-label="Loading" />
    </div>
  )
}

const router = createBrowserRouter(
  [
    { path: "/login", element: <LoginPage />, errorElement: <RouteError /> },
    {
      path: "/",
      // The whole signed-in area (sidebar, menus, pages) is code-split: the login
      // screen downloads only what it needs.
      lazy: async () => {
        const { AppShell } = await import("@/components/app-shell")
        return {
          element: (
            <RequireAuth>
              <AppShell />
            </RequireAuth>
          ),
        }
      },
      errorElement: <RouteError />,
      // Shown while a code-split page loads on first visit.
      HydrateFallback: PageLoader,
      // Pages are code-split: the login screen never downloads charts or tables.
      children: [
        { index: true, lazy: () => import("@/pages/dashboard").then((m) => ({ Component: m.DashboardPage })) },
        {
          path: "customers",
          lazy: () => import("@/pages/customers").then((m) => ({ Component: m.CustomersPage })),
          // Add / Edit open as side sheets over the list.
          children: [
            {
              path: "new",
              lazy: async () => {
                const { NewCustomerSheet } = await import("@/features/customers/customer-sheets")
                return {
                  element: (
                    <RequireAuth roles={["admin"]}>
                      <NewCustomerSheet />
                    </RequireAuth>
                  ),
                }
              },
            },
            {
              path: ":id/edit",
              lazy: async () => {
                const { EditCustomerSheet } = await import("@/features/customers/customer-sheets")
                return {
                  element: (
                    <RequireAuth roles={["admin"]}>
                      <EditCustomerSheet />
                    </RequireAuth>
                  ),
                }
              },
            },
          ],
        },
        {
          path: "audit",
          lazy: async () => {
            const { AuditPage } = await import("@/pages/audit")
            return {
              element: (
                <RequireAuth roles={["admin"]}>
                  <AuditPage />
                </RequireAuth>
              ),
            }
          },
        },
        { path: "*", element: <NotFoundPage /> },
      ],
    },
  ],
  { basename: import.meta.env.BASE_URL.replace(/\/$/, "") },
)

export default function App() {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
        {/* Top-centre sits in the empty middle of the header: it covers neither the
            search/theme controls (top-right) nor pagination and sheet buttons (bottom-right). */}
        <Toaster richColors position="top-center" closeButton />
      </QueryClientProvider>
    </ThemeProvider>
  )
}
