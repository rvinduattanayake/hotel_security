import {
  ArrowDownIcon,
  ArrowUpDownIcon,
  ArrowUpIcon,
  BedDoubleIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CopyIcon,
  MoreHorizontalIcon,
  PencilIcon,
  SearchIcon,
  SearchXIcon,
  Trash2Icon,
  UserPlusIcon,
  UsersIcon,
  XIcon,
} from "lucide-react"
import { useState } from "react"
import { Link, Outlet, useLocation, useNavigate } from "react-router"
import { toast } from "sonner"
import { EmptyState, ErrorState } from "@/components/states"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useAuth } from "@/features/auth/auth"
import { useCustomers, type Customer } from "@/features/customers/customers"
import { DeleteCustomerDialog } from "@/features/customers/delete-customer-dialog"
import { PhoneCell } from "@/features/customers/phone-cell"
import { useCustomerList, type SortKey } from "@/features/customers/use-customer-list"
import { formatDateTime, initials, parseServerDate, relativeTime } from "@/lib/format"
import { cn } from "@/lib/utils"

export function CustomersPage() {
  const { data: auth } = useAuth()
  const isAdmin = auth?.user?.role === "admin"
  const customers = useCustomers()
  const list = useCustomerList(customers.data)
  const [deleteTarget, setDeleteTarget] = useState<Customer | null>(null)
  const navigate = useNavigate()
  const location = useLocation()

  // The edit/add sheets return to this exact view (search, sort, page).
  const openEdit = (c: Customer) => navigate(`/customers/${c.id}/edit`, { state: { listSearch: location.search } })
  const openNew = () => navigate("/customers/new", { state: { listSearch: location.search } })

  const columns = isAdmin ? 6 : 5

  return (
    <div className="grid gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-widest text-gold-text uppercase">
            {isAdmin ? "Full access" : "Limited access"}
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">Customers</h1>
          <p className="mt-1 text-muted-foreground">
            {isAdmin
              ? "Search, review and manage guest records."
              : "Phone numbers are masked. Revealing one is recorded in the audit log."}
          </p>
        </div>
        {isAdmin && (
          <Button size="lg" className="h-10 px-4" onClick={openNew}>
            <UserPlusIcon /> Add customer
          </Button>
        )}
      </div>

      <Card className="gap-0 py-0 shadow-sm">
        {/* Toolbar */}
        <div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={list.q}
              onChange={(e) => list.setQuery(e.target.value)}
              placeholder="Search name, email or room…"
              aria-label="Search customers"
              className="h-9 pr-8 pl-9 [&::-webkit-search-cancel-button]:hidden"
            />
            {list.q && (
              <button
                type="button"
                onClick={() => list.setQuery("")}
                className="absolute top-1/2 right-2 grid size-5 -translate-y-1/2 place-items-center rounded text-muted-foreground hover:text-foreground"
                aria-label="Clear search"
              >
                <XIcon className="size-3.5" />
              </button>
            )}
          </div>
          {customers.data && (
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {list.q
                ? `${list.matched} of ${list.total} customers`
                : `${list.total} ${list.total === 1 ? "customer" : "customers"}`}
            </p>
          )}
        </div>

        {customers.isError ? (
          <div className="p-6">
            <ErrorState message={customers.error.message} onRetry={() => customers.refetch()} />
          </div>
        ) : customers.data && list.total === 0 ? (
          <EmptyState
            icon={<UsersIcon />}
            title="No customers yet"
            description={isAdmin ? "Add your first guest to get started." : "Customer records will appear here."}
            action={
              isAdmin && (
                <Button size="sm" onClick={openNew}>
                  <UserPlusIcon /> Add customer
                </Button>
              )
            }
          />
        ) : customers.data && list.matched === 0 ? (
          <EmptyState
            icon={<SearchXIcon />}
            title="No matches"
            description={`Nothing matches “${list.q}”.`}
            action={
              <Button variant="outline" size="sm" onClick={() => list.setQuery("")}>
                Clear search
              </Button>
            }
          />
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden md:block">
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow className="hover:bg-transparent">
                    <SortHead label="ID" sortKey="id" list={list} className="w-20 pl-6" />
                    <SortHead label="Guest" sortKey="full_name" list={list} />
                    <TableHead className="text-xs tracking-wide uppercase">Phone</TableHead>
                    <SortHead label="Room" sortKey="room_number" list={list} />
                    <SortHead label="Added" sortKey="created_at" list={list} />
                    {isAdmin && (
                      <TableHead className="w-14 pr-6">
                        <span className="sr-only">Actions</span>
                      </TableHead>
                    )}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {customers.isPending
                    ? Array.from({ length: 6 }, (_, i) => (
                        <TableRow key={i}>
                          {Array.from({ length: columns }, (_, j) => (
                            <TableCell key={j} className={j === 0 ? "pl-6" : undefined}>
                              <Skeleton className="h-4 w-full max-w-32" />
                            </TableCell>
                          ))}
                        </TableRow>
                      ))
                    : list.rows.map((c) => (
                        <TableRow key={c.id} className="group">
                          <TableCell className="pl-6 font-mono text-xs text-muted-foreground tabular-nums">#{c.id}</TableCell>
                          <TableCell>
                            <GuestIdentity customer={c} />
                          </TableCell>
                          <TableCell>
                            <PhoneCell customer={c} />
                          </TableCell>
                          <TableCell>
                            <RoomBadge room={c.room_number} />
                          </TableCell>
                          <TableCell>
                            <AddedAt value={c.created_at} />
                          </TableCell>
                          {isAdmin && (
                            <TableCell className="pr-6 text-right">
                              <RowMenu customer={c} onEdit={openEdit} onDelete={setDeleteTarget} />
                            </TableCell>
                          )}
                        </TableRow>
                      ))}
                </TableBody>
              </Table>
            </div>

            {/* Mobile cards */}
            <ul className="divide-y md:hidden">
              {customers.isPending
                ? Array.from({ length: 4 }, (_, i) => (
                    <li key={i} className="flex gap-3 p-4">
                      <Skeleton className="size-9 rounded-full" />
                      <div className="grid flex-1 gap-2">
                        <Skeleton className="h-4 w-40" />
                        <Skeleton className="h-3 w-56" />
                      </div>
                    </li>
                  ))
                : list.rows.map((c) => (
                    <li key={c.id} className="grid gap-3 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <GuestIdentity customer={c} />
                        {isAdmin && <RowMenu customer={c} onEdit={openEdit} onDelete={setDeleteTarget} />}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pl-12 text-sm">
                        <RoomBadge room={c.room_number} />
                        <PhoneCell customer={c} />
                        <AddedAt value={c.created_at} />
                      </div>
                    </li>
                  ))}
            </ul>

            {/* Pagination */}
            {customers.data && (
              <div className="flex items-center justify-between gap-3 border-t px-4 py-3 text-sm text-muted-foreground sm:px-6">
                <p>
                  Showing <span className="font-medium text-foreground">{list.from}–{list.to}</span> of{" "}
                  <span className="font-medium text-foreground">{list.matched}</span>
                </p>
                <div className="flex items-center gap-1">
                  <Button
                    variant="outline"
                    size="icon-sm"
                    onClick={() => list.setPage(list.page - 1)}
                    disabled={list.page <= 1}
                    aria-label="Previous page"
                  >
                    <ChevronLeftIcon />
                  </Button>
                  <span className="px-2 tabular-nums">
                    {list.page} / {list.pageCount}
                  </span>
                  <Button
                    variant="outline"
                    size="icon-sm"
                    onClick={() => list.setPage(list.page + 1)}
                    disabled={list.page >= list.pageCount}
                    aria-label="Next page"
                  >
                    <ChevronRightIcon />
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </Card>

      <DeleteCustomerDialog customer={deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)} />

      {/* Add / Edit sheets render here */}
      <Outlet />
    </div>
  )
}

function SortHead({ label, sortKey, list, className }: {
  label: string
  sortKey: SortKey
  list: ReturnType<typeof useCustomerList>
  className?: string
}) {
  const active = list.sort === sortKey
  const Icon = !active ? ArrowUpDownIcon : list.dir === "asc" ? ArrowUpIcon : ArrowDownIcon

  return (
    <TableHead
      className={cn("text-xs tracking-wide uppercase", className)}
      aria-sort={active ? (list.dir === "asc" ? "ascending" : "descending") : "none"}
    >
      <button
        type="button"
        onClick={() => list.toggleSort(sortKey)}
        className={cn(
          "-ml-2 inline-flex items-center gap-1.5 rounded px-2 py-1 uppercase transition-colors hover:bg-muted hover:text-foreground",
          active && "text-foreground",
        )}
      >
        {label}
        <Icon className={cn("size-3.5", !active && "opacity-40")} />
      </button>
    </TableHead>
  )
}

function GuestIdentity({ customer }: { customer: Customer }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground">
        {initials(customer.full_name)}
      </span>
      <div className="min-w-0">
        <p className="truncate font-medium">{customer.full_name}</p>
        <p className="truncate text-xs text-muted-foreground">{customer.email}</p>
      </div>
    </div>
  )
}

export function RoomBadge({ room }: { room: string }) {
  return (
    <Badge variant="outline" className="border-gold/40 bg-gold/10 text-gold-text">
      <BedDoubleIcon /> {room}
    </Badge>
  )
}

function AddedAt({ value }: { value: string | null }) {
  const date = parseServerDate(value)
  if (!date) return <span className="text-muted-foreground">—</span>
  return (
    <time dateTime={date.toISOString()} title={formatDateTime(date)} className="text-sm text-muted-foreground">
      {relativeTime(date)}
    </time>
  )
}

function RowMenu({ customer, onEdit, onDelete }: {
  customer: Customer
  onEdit: (c: Customer) => void
  onDelete: (c: Customer) => void
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${customer.full_name}`}>
          <MoreHorizontalIcon />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuItem onSelect={() => onEdit(customer)}>
          <PencilIcon /> Edit
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={() =>
            navigator.clipboard.writeText(customer.email).then(
              () => toast.success("Email copied"),
              () => toast.error("Couldn't copy to the clipboard"),
            )
          }
        >
          <CopyIcon /> Copy email
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={() => onDelete(customer)}>
          <Trash2Icon /> Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** Small link used by other pages to jump into the list. */
export function ViewAllCustomersLink() {
  return (
    <Button asChild variant="ghost" size="sm">
      <Link to="/customers">
        View all <ChevronRightIcon />
      </Link>
    </Button>
  )
}
