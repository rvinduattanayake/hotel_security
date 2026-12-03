import { zodResolver } from "@hookform/resolvers/zod"
import { BedDoubleIcon, CheckIcon, Loader2Icon, LockIcon, MailIcon, PhoneIcon, UserIcon } from "lucide-react"
import type { ReactNode } from "react"
import { useForm } from "react-hook-form"
import { IconField } from "@/components/icon-input"
import { Button } from "@/components/ui/button"
import { ApiError } from "@/lib/api"
import { customerSchema, type CustomerInput } from "./customers"

type Props = {
  defaultValues?: CustomerInput
  submitLabel: string
  phoneHint: string
  onSubmit: (values: CustomerInput) => Promise<unknown>
  onCancel: () => void
  /** Extra footer content on the left (e.g. a delete button in edit mode). */
  footerStart?: ReactNode
}

const empty: CustomerInput = { full_name: "", email: "", phone: "", room_number: "" }

export function CustomerForm({ defaultValues = empty, submitLabel, phoneHint, onSubmit, onCancel, footerStart }: Props) {
  const form = useForm({
    resolver: zodResolver(customerSchema),
    defaultValues,
  })
  const { errors, isSubmitting } = form.formState

  const submit = form.handleSubmit(async (values) => {
    try {
      await onSubmit(values)
    } catch (error) {
      // Map server-side validation errors back onto the fields.
      if (error instanceof ApiError && error.fields) {
        for (const [field, message] of Object.entries(error.fields)) {
          form.setError(field as keyof CustomerInput, { message })
        }
      }
      form.setError("root", { message: error instanceof Error ? error.message : "Save failed." })
    }
  })

  return (
    <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col" noValidate>
      <div className="grid flex-1 content-start gap-5 overflow-y-auto px-6 py-6">
        {errors.root && (
          <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
            {errors.root.message}
          </p>
        )}

        <IconField
          id="full_name"
          label="Full name"
          icon={<UserIcon />}
          autoComplete="off"
          autoFocus
          error={errors.full_name?.message}
          {...form.register("full_name")}
        />

        <IconField
          id="email"
          type="email"
          label="Email"
          icon={<MailIcon />}
          autoComplete="off"
          error={errors.email?.message}
          {...form.register("email")}
        />

        <IconField
          id="phone"
          type="tel"
          label="Phone number"
          icon={<PhoneIcon />}
          autoComplete="off"
          error={errors.phone?.message}
          hint={
            <>
              <LockIcon /> {phoneHint}
            </>
          }
          {...form.register("phone")}
        />

        <IconField
          id="room_number"
          label="Room"
          icon={<BedDoubleIcon />}
          autoComplete="off"
          error={errors.room_number?.message}
          className="max-w-40"
          {...form.register("room_number")}
        />
      </div>

      <div className="flex items-center gap-2 border-t bg-muted/40 px-6 py-4">
        {footerStart}
        <div className="ml-auto flex gap-2">
          <Button type="button" variant="outline" size="lg" className="h-10 px-4" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" size="lg" className="h-10 px-4" disabled={isSubmitting}>
            {isSubmitting ? <Loader2Icon className="animate-spin" /> : <CheckIcon />}
            {submitLabel}
          </Button>
        </div>
      </div>
    </form>
  )
}
