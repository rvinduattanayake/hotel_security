import { BedDoubleIcon, FileClockIcon, LayoutDashboardIcon, LogOutIcon, MoonIcon, SunIcon, UserPlusIcon, UsersIcon } from "lucide-react"
import { useNavigate } from "react-router"
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { useAuth } from "@/features/auth/auth"
import { useCustomers } from "@/features/customers/customers"
import { initials } from "@/lib/format"
import { useTheme } from "@/lib/theme"

/**
 * ⌘K / Ctrl+K palette: jump to pages, customers and common actions.
 * Loaded on first open (the shortcut itself lives in AppShell).
 */
export function CommandMenu({ open, onOpenChange, onSignOut }: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSignOut: () => void
}) {
  const navigate = useNavigate()
  const { data: auth } = useAuth()
  const isAdmin = auth?.user?.role === "admin"
  const customers = useCustomers()
  const { resolvedTheme, setTheme } = useTheme()

  const run = (action: () => void) => {
    onOpenChange(false)
    action()
  }

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Search"
      description="Search customers, pages and actions"
      className="sm:max-w-xl"
    >
      {/* Plain substring matching: "ruwan" should find Ruwan, not every name containing r…u…w…a…n. */}
      <Command filter={(value, search) => (value.toLowerCase().includes(search.trim().toLowerCase()) ? 1 : 0)}>
        <CommandInput placeholder="Search customers, rooms or actions…" />
        <CommandList>
          <CommandEmpty>No results.</CommandEmpty>

          {customers.data && customers.data.length > 0 && (
            <CommandGroup heading="Customers">
              {customers.data.map((c) => (
                <CommandItem
                  key={c.id}
                  // cmdk matches on this value: name, email and room are all searchable.
                  value={`${c.full_name} ${c.email} room ${c.room_number} #${c.id}`}
                  onSelect={() =>
                    run(() =>
                      isAdmin
                        ? navigate(`/customers/${c.id}/edit`)
                        : navigate(`/customers?q=${encodeURIComponent(c.full_name)}`),
                    )
                  }
                >
                  <span className="grid size-6 place-items-center rounded-full bg-secondary text-[10px] font-semibold text-secondary-foreground">
                    {initials(c.full_name)}
                  </span>
                  <span className="shrink-0 font-medium">{c.full_name}</span>
                  <span className="hidden min-w-0 truncate text-xs text-muted-foreground sm:inline">{c.email}</span>
                  <span className="ml-auto inline-flex items-center gap-1 text-xs text-muted-foreground">
                    <BedDoubleIcon className="size-3.5" /> {c.room_number}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}

          <CommandGroup heading="Go to">
            <CommandItem value="go dashboard home" onSelect={() => run(() => navigate("/"))}>
              <LayoutDashboardIcon /> Dashboard
            </CommandItem>
            <CommandItem value="go customers guests list" onSelect={() => run(() => navigate("/customers"))}>
              <UsersIcon /> Customers
            </CommandItem>
            {isAdmin && (
              <CommandItem value="go audit log security activity" onSelect={() => run(() => navigate("/audit"))}>
                <FileClockIcon /> Audit log
              </CommandItem>
            )}
          </CommandGroup>

          <CommandGroup heading="Actions">
            {isAdmin && (
              <CommandItem value="add new customer guest create" onSelect={() => run(() => navigate("/customers/new"))}>
                <UserPlusIcon /> Add customer
              </CommandItem>
            )}
            <CommandItem
              value="toggle theme dark light mode"
              onSelect={() => run(() => setTheme(resolvedTheme === "dark" ? "light" : "dark"))}
            >
              {resolvedTheme === "dark" ? <SunIcon /> : <MoonIcon />}
              Switch to {resolvedTheme === "dark" ? "light" : "dark"} mode
            </CommandItem>
            <CommandItem value="sign out log out logout" onSelect={() => run(onSignOut)}>
              <LogOutIcon /> Sign out
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </Command>
    </CommandDialog>
  )
}
