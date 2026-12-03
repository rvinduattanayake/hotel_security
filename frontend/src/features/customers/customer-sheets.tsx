import { Trash2Icon } from "lucide-react"
import { useState, type ReactNode } from "react"
import { useLocation, useNavigate, useParams } from "react-router"
import { toast } from "sonner"
import { ErrorState } from "@/components/states"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { CustomerForm } from "./customer-form"
import { useCreateCustomer, useCustomer, useUpdateCustomer } from "./customers"
import { DeleteCustomerDialog } from "./delete-customer-dialog"

/**
 * Add/Edit open as a side panel over the customer list. They are real routes
 * (/customers/new, /customers/:id/edit), so links and the back button work.
 */
function useCloseToList() {
  const navigate = useNavigate()
  const location = useLocation()
  // Keep the list's search/sort/page when closing.
  const back = (location.state as { listSearch?: string } | null)?.listSearch ?? ""
  return () => navigate(`/customers${back}`)
}

function CustomerSheet({ eyebrow, title, description, children, onClose }: {
  eyebrow: string
  title: string
  description: string
  children: ReactNode
  onClose: () => void
}) {
  // Animate out before leaving the route.
  const [open, setOpen] = useState(true)

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          setOpen(false)
          setTimeout(onClose, 200)
        }
      }}
    >
      <SheetContent className="flex w-full flex-col gap-0 p-0 sm:max-w-md">
        <SheetHeader className="border-b px-6 py-5">
          <p className="text-xs font-semibold tracking-widest text-gold-text uppercase">{eyebrow}</p>
          <SheetTitle className="text-xl font-bold tracking-tight">{title}</SheetTitle>
          <SheetDescription>{description}</SheetDescription>
        </SheetHeader>
        {children}
      </SheetContent>
    </Sheet>
  )
}

export function NewCustomerSheet() {
  const create = useCreateCustomer()
  const close = useCloseToList()

  return (
    <CustomerSheet
      eyebrow="New record"
      title="Add customer"
      description="The phone number is encrypted before it is stored."
      onClose={close}
    >
      <CustomerForm
        submitLabel="Save customer"
        phoneHint="Stored with AES-256-GCM encryption"
        onCancel={close}
        onSubmit={async (values) => {
          const customer = await create.mutateAsync(values)
          toast.success(`${customer.full_name} was added`)
          close()
        }}
      />
    </CustomerSheet>
  )
}

export function EditCustomerSheet() {
  const id = Number(useParams().id)
  const customer = useCustomer(id)
  const update = useUpdateCustomer(id)
  const close = useCloseToList()
  const [confirmDelete, setConfirmDelete] = useState(false)

  return (
    <CustomerSheet
      eyebrow={`Customer #${id}`}
      title="Edit customer"
      description="Update customer information securely."
      onClose={close}
    >
      {customer.isPending ? (
        <div className="grid gap-5 p-6">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="grid gap-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-10 w-full" />
            </div>
          ))}
        </div>
      ) : customer.isError ? (
        <div className="p-6">
          <ErrorState message={customer.error.message} onRetry={() => customer.refetch()} />
        </div>
      ) : (
        <>
          <CustomerForm
            defaultValues={{
              full_name: customer.data.full_name,
              email: customer.data.email,
              phone: customer.data.phone ?? "",
              room_number: customer.data.room_number,
            }}
            submitLabel="Save changes"
            phoneHint="Re-encrypted with AES-256-GCM on save"
            onCancel={close}
            onSubmit={async (values) => {
              const saved = await update.mutateAsync(values)
              toast.success(`${saved.full_name} was updated`)
              close()
            }}
            footerStart={
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                onClick={() => setConfirmDelete(true)}
                aria-label="Delete customer"
                title="Delete customer"
              >
                <Trash2Icon />
              </Button>
            }
          />
          <DeleteCustomerDialog
            customer={confirmDelete ? customer.data : null}
            onOpenChange={(open) => !open && setConfirmDelete(false)}
            onDeleted={close}
          />
        </>
      )}
    </CustomerSheet>
  )
}
