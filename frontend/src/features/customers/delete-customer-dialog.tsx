import { Trash2Icon } from "lucide-react"
import { toast } from "sonner"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { useDeleteCustomer, type Customer } from "./customers"

/**
 * Controlled confirm dialog (opened from a row menu or the edit sheet).
 * Confirming sends a CSRF-protected DELETE.
 */
export function DeleteCustomerDialog({ customer, onOpenChange, onDeleted }: {
  customer: Customer | null
  onOpenChange: (open: boolean) => void
  onDeleted?: () => void
}) {
  const remove = useDeleteCustomer()

  const confirm = () => {
    if (!customer) return
    const { id, full_name } = customer
    remove.mutate(id, {
      onSuccess: () => {
        toast.success(`${full_name} was deleted`)
        onDeleted?.()
      },
      onError: (error) => toast.error(error.message),
    })
  }

  return (
    <AlertDialog open={customer !== null} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogMedia className="bg-destructive/10 text-destructive">
            <Trash2Icon />
          </AlertDialogMedia>
          <AlertDialogTitle>Delete this customer?</AlertDialogTitle>
          <AlertDialogDescription>
            <strong className="font-medium text-foreground">{customer?.full_name}</strong> (room{" "}
            {customer?.room_number}) will be permanently removed. This can't be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={confirm} variant="danger">
            Delete customer
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
