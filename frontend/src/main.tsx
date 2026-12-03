import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "./index.css"
import App from "./App.tsx"
import { authQuery } from "@/features/auth/auth"
import { queryClient } from "@/lib/query-client"

/**
 * Early start: instead of the default waterfall (script → auth check → shell code →
 * page code → page data), kick everything off at once. The router's lazy routes
 * import these same modules, so they reuse the downloads already in flight.
 */
const path = window.location.pathname.slice(import.meta.env.BASE_URL.length - 1) || "/"
if (!path.startsWith("/login")) {
  void import("@/components/app-shell")
  // (The dashboard chart is deliberately not preloaded: on slow connections it would
  //  compete with the code for the tiles above it. It loads as the dashboard renders.)
  if (path === "/") {
    void import("@/pages/dashboard")
  } else if (path.startsWith("/customers")) {
    void import("@/pages/customers")
  } else if (path.startsWith("/audit")) {
    void import("@/pages/audit")
  }

  queryClient.prefetchQuery(authQuery).then(() => {
    const signedIn = queryClient.getQueryData(authQuery.queryKey)?.user
    if (signedIn && (path === "/" || path.startsWith("/customers"))) {
      void import("@/features/customers/customers").then((m) => queryClient.prefetchQuery(m.customersQuery))
    }
  })
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
