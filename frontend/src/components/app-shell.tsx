import {
  ChevronsUpDownIcon,
  FileClockIcon,
  LayoutDashboardIcon,
  LogOutIcon,
  MonitorIcon,
  MoonIcon,
  SearchIcon,
  SunIcon,
  UsersIcon,
} from "lucide-react"
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react"
import { Link, Outlet, useLocation, useNavigate } from "react-router"
import { toast } from "sonner"
import { BrandMark } from "@/components/brand"
import { ThemeToggle } from "@/components/theme-toggle"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Separator } from "@/components/ui/separator"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar"
import { TooltipProvider } from "@/components/ui/tooltip"
import { roleLabel, useAuth, useLogout, type Role, type SignOutReason } from "@/features/auth/auth"
import { SessionTimeout } from "@/features/auth/session-timeout"
import { useTheme, type Theme } from "@/lib/theme"

const NAV: { to: string; label: string; icon: typeof UsersIcon; end: boolean; roles?: Role[] }[] = [
  { to: "/", label: "Dashboard", icon: LayoutDashboardIcon, end: true },
  { to: "/customers", label: "Customers", icon: UsersIcon, end: false },
  { to: "/audit", label: "Audit log", icon: FileClockIcon, end: false, roles: ["admin"] },
]

/** Sidebar open/closed state is remembered in a cookie by the shadcn sidebar. */
function readSidebarCookie() {
  return !document.cookie.split("; ").includes("sidebar_state=false")
}

/** Top-level section for the current URL: drives the page title, focus and transitions. */
function sectionOf(pathname: string) {
  if (pathname.startsWith("/customers")) return { key: "customers", title: "Customers" }
  if (pathname.startsWith("/audit")) return { key: "audit", title: "Audit log" }
  if (pathname === "/") return { key: "dashboard", title: "Dashboard" }
  return { key: "other", title: "Not found" }
}

// The palette (cmdk + all its items) is only downloaded the first time it's opened.
const CommandMenu = lazy(() => import("@/components/command-menu").then((m) => ({ default: m.CommandMenu })))

export function AppShell() {
  const { data: auth } = useAuth()
  const logout = useLogout()
  const navigate = useNavigate()
  const location = useLocation()
  const section = sectionOf(location.pathname)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [paletteLoaded, setPaletteLoaded] = useState(false)
  const mainRef = useRef<HTMLElement>(null)
  const firstRender = useRef(true)

  const openPalette = useCallback((open: boolean) => {
    if (open) setPaletteLoaded(true)
    setPaletteOpen(open)
  }, [])

  // Ctrl+K / ⌘K anywhere.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        setPaletteLoaded(true)
        setPaletteOpen((open) => !open)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  // On section change: update the tab title and move focus to the content, so
  // keyboard and screen-reader users land on the new page (not left in the sidebar).
  useEffect(() => {
    document.title = `${section.title} · Walawwa Rockside`
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    mainRef.current?.focus({ preventScroll: true })
    window.scrollTo({ top: 0 })
  }, [section.key, section.title])

  const signOut = useCallback(
    (reason?: SignOutReason) =>
      logout.mutate(reason, {
        onSuccess: () => !reason && toast.success("Signed out"),
        onSettled: () => navigate("/login", { replace: true, state: null }),
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [navigate],
  )
  const signOutIdle = useCallback(() => signOut("idle"), [signOut])
  const signOutNow = useCallback(() => signOut(), [signOut])

  return (
    // Tooltips are only used inside the signed-in area, so their provider lives here (not on the login page).
    <TooltipProvider delayDuration={300}>
      <SidebarProvider defaultOpen={readSidebarCookie()}>
        <a
          href="#main"
          className="sr-only z-50 rounded-md bg-gold px-4 py-2 text-sm font-semibold text-gold-foreground shadow-lg focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          Skip to main content
        </a>
        <AppSidebar onSignOut={signOutNow} signingOut={logout.isPending} />

        <SidebarInset className="min-w-0">
          <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b bg-background/80 px-4 backdrop-blur supports-backdrop-filter:bg-background/70 sm:px-6">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-1 h-5!" />
            <p className="truncate text-sm font-medium">{section.title}</p>

            <div className="ml-auto flex items-center gap-1.5">
              <Button
                variant="outline"
                className="h-8 w-9 justify-center gap-2 px-0 text-muted-foreground sm:w-56 sm:justify-start sm:px-3"
                onClick={() => openPalette(true)}
              >
                <SearchIcon />
                {/* Visible from sm up; on phones it stays as the button's accessible name. */}
                <span className="sr-only flex-1 text-left text-sm font-normal sm:not-sr-only">Search…</span>
                <kbd className="pointer-events-none hidden rounded border bg-muted px-1.5 font-mono text-[10px] font-medium sm:inline">
                  Ctrl K
                </kbd>
              </Button>
              <ThemeToggle />
            </div>
          </header>

          <main
            id="main"
            ref={mainRef}
            tabIndex={-1}
            aria-label={section.title}
            className="mx-auto w-full max-w-6xl px-4 py-8 outline-none sm:px-6 sm:py-10"
          >
            {/* Keyed by section (not full path) so opening a side sheet doesn't re-animate the list. */}
            <div key={section.key} className="motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-1 motion-safe:duration-300">
              <Outlet />
            </div>
          </main>
        </SidebarInset>

        {paletteLoaded && (
          <Suspense fallback={null}>
            <CommandMenu open={paletteOpen} onOpenChange={openPalette} onSignOut={signOutNow} />
          </Suspense>
        )}

        {auth?.session && (
          <SessionTimeout idleTimeout={auth.session.idle_timeout} onTimeout={signOutIdle} onSignOut={signOutNow} />
        )}
      </SidebarProvider>
    </TooltipProvider>
  )
}


function AppSidebar({ onSignOut, signingOut }: { onSignOut: () => void; signingOut: boolean }) {
  const { data } = useAuth()
  const user = data?.user
  const location = useLocation()
  const { theme, setTheme } = useTheme()
  const { isMobile, setOpenMobile } = useSidebar()

  const isActive = (to: string, end: boolean) =>
    end ? location.pathname === to : location.pathname === to || location.pathname.startsWith(`${to}/`)

  return (
    // Landmark so screen-reader users can jump straight to navigation.
    <nav aria-label="Main navigation">
      <Sidebar collapsible="icon">
        <SidebarHeader className="h-14 justify-center border-b border-sidebar-border">
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton asChild size="lg" className="hover:bg-transparent active:bg-transparent">
                <Link to="/">
                  <BrandMark className="size-8 shrink-0" />
                  <span className="grid leading-tight">
                    <span className="text-sm font-bold text-white">Walawwa Rockside</span>
                    <span className="text-xs text-sidebar-foreground/70">Security Console</span>
                  </span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>

        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel className="text-sidebar-foreground/70">Workspace</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {NAV.filter((item) => !item.roles || (user && item.roles.includes(user.role))).map((item) => {
                  const active = isActive(item.to, item.end)
                  return (
                    <SidebarMenuItem key={item.to}>
                      <SidebarMenuButton
                        asChild
                        isActive={active}
                        tooltip={item.label}
                        className="data-active:text-white data-active:[&_svg]:text-gold"
                      >
                        <Link to={item.to} onClick={() => isMobile && setOpenMobile(false)} aria-current={active ? "page" : undefined}>
                          <item.icon />
                          <span>{item.label}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>

        {user && (
          <SidebarFooter className="border-t border-sidebar-border">
            <SidebarMenu>
              <SidebarMenuItem>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <SidebarMenuButton size="lg" className="data-open:bg-sidebar-accent">
                      {/* Spoken name "Account menu: admin Administrator" still contains the visible text. */}
                      <span className="sr-only">Account menu:</span>
                      <Avatar className="size-8 rounded-lg">
                        <AvatarFallback className="rounded-lg bg-gold font-semibold text-gold-foreground">
                          {user.username.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <span className="grid flex-1 text-left leading-tight">
                        <span className="truncate text-sm font-medium text-white">{user.username}</span>
                        <span className="truncate text-xs text-sidebar-foreground/70">{roleLabel[user.role]}</span>
                      </span>
                      <ChevronsUpDownIcon className="ml-auto" />
                    </SidebarMenuButton>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent side={isMobile ? "top" : "right"} align="end" className="w-56">
                    <DropdownMenuLabel>
                      <div className="text-sm font-medium text-foreground">{user.username}</div>
                      <div className="text-xs font-normal text-muted-foreground">{roleLabel[user.role]}</div>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuLabel className="text-xs text-muted-foreground">Theme</DropdownMenuLabel>
                    <DropdownMenuRadioGroup value={theme} onValueChange={(v) => setTheme(v as Theme)}>
                      <DropdownMenuRadioItem value="light">
                        <SunIcon /> Light
                      </DropdownMenuRadioItem>
                      <DropdownMenuRadioItem value="dark">
                        <MoonIcon /> Dark
                      </DropdownMenuRadioItem>
                      <DropdownMenuRadioItem value="system">
                        <MonitorIcon /> System
                      </DropdownMenuRadioItem>
                    </DropdownMenuRadioGroup>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem variant="destructive" onSelect={onSignOut} disabled={signingOut}>
                      <LogOutIcon /> Sign out
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarFooter>
        )}

        <SidebarRail />
      </Sidebar>
    </nav>
  )
}
