import {
  CircleAlertIcon,
  EyeIcon,
  EyeOffIcon,
  FileClockIcon,
  KeyRoundIcon,
  Loader2Icon,
  LockIcon,
  LogInIcon,
  ShieldCheckIcon,
  TimerOffIcon,
  UserIcon,
} from "lucide-react"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { Navigate, useLocation, useNavigate } from "react-router"
import { BrandMark } from "@/components/brand"
import { IconField } from "@/components/icon-input"
import { ThemeToggle } from "@/components/theme-toggle"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"
import { takeSignOutReason, useAuth, useLogin, type SessionInfo } from "@/features/auth/auth"
import { formatDateTime, parseServerDate, relativeTime } from "@/lib/format"

/** After sign-in: warn about failed attempts on the account, otherwise say when they were last here. */
function announceSignIn(session: SessionInfo | null) {
  if (!session) return
  const failed = session.failed_attempts
  const previous = parseServerDate(session.previous_login?.at)

  if (failed > 0) {
    toast.warning(`${failed} failed sign-in ${failed === 1 ? "attempt" : "attempts"} since your last visit`, {
      description: "If this wasn't you, tell an administrator.",
      duration: 10_000,
    })
  } else if (previous) {
    toast("Welcome back", { description: `Last signed in ${relativeTime(previous)} · ${formatDateTime(previous)}` })
  }
}

const FEATURES = [
  { icon: KeyRoundIcon, title: "Encrypted at rest", text: "Guest phone numbers are stored with AES-256-GCM." },
  { icon: ShieldCheckIcon, title: "Role-based access", text: "Front-desk staff only see what they need." },
  { icon: FileClockIcon, title: "Every access logged", text: "Sign-ins, changes and number reveals are audited." },
]

export function LoginPage() {
  const { data } = useAuth()
  const login = useLogin()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? "/"
  const [showPassword, setShowPassword] = useState(false)
  // Why the previous session ended (read once, then cleared).
  const [signOutReason] = useState(takeSignOutReason)

  // Plain react-hook-form rules (no zod) keep the login screen's download small.
  const form = useForm({ defaultValues: { username: "", password: "" } })

  if (data?.user) return <Navigate to={from} replace />

  const onSubmit = form.handleSubmit((values) =>
    login.mutate(values, {
      onSuccess: ({ session }) => {
        announceSignIn(session)
        navigate(from, { replace: true })
      },
      onError: () => form.resetField("password"),
    }),
  )

  return (
    <div className="grid min-h-svh lg:grid-cols-[1.1fr_1fr]">
      {/* Brand panel (desktop) */}
      <aside className="relative hidden overflow-hidden bg-[#0b1120] p-12 text-white lg:flex lg:flex-col">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_15%,rgba(201,162,39,0.28),transparent_45%),radial-gradient(circle_at_90%_95%,rgba(106,168,245,0.16),transparent_45%),linear-gradient(150deg,#0b1120,#24314d)]"
        />
        {/* Subtle grid texture */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:linear-gradient(white_1px,transparent_1px),linear-gradient(90deg,white_1px,transparent_1px)] [background-size:44px_44px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]"
        />

        <div className="relative flex items-center gap-3">
          <BrandMark className="size-10" />
          <span className="text-lg font-bold tracking-tight">
            Walawwa <span className="font-medium text-gold">Rockside</span>
          </span>
        </div>

        <div className="relative my-auto max-w-md">
          <p className="text-xs font-semibold tracking-widest text-gold uppercase">Security console</p>
          <h2 className="mt-3 text-4xl leading-tight font-bold tracking-tight">
            Guest information,
            <br />
            protected by design.
          </h2>
          <ul className="mt-10 grid gap-6">
            {FEATURES.map((f) => (
              <li key={f.title} className="flex gap-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-white/8 text-gold ring-1 ring-white/10">
                  <f.icon className="size-5" />
                </span>
                <div>
                  <p className="font-semibold">{f.title}</p>
                  <p className="text-sm text-white/65">{f.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-white/45">© {new Date().getFullYear()} Walawwa Rockside · Customer Information Security System</p>
      </aside>

      {/* Form */}
      <main className="relative flex items-center justify-center bg-background px-4 py-12 sm:px-8">
        <ThemeToggle className="absolute top-4 right-4" />

        <div className="w-full max-w-sm animate-in fade-in-0 slide-in-from-bottom-2 duration-500">
          <div className="mb-8 lg:hidden">
            <BrandMark className="size-12" />
          </div>

          <h1 className="text-2xl font-bold tracking-tight">Sign in</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            <span className="lg:hidden">Walawwa Rockside · </span>Customer Information Security System
          </p>

          <form onSubmit={onSubmit} className="mt-8 grid gap-5" noValidate>
            {signOutReason && !login.isError && (
              <Alert className="border-warning/30 bg-warning/5">
                <TimerOffIcon className="text-warning" />
                <AlertDescription className="text-foreground">
                  You were signed out after a period of inactivity. Please sign in again.
                </AlertDescription>
              </Alert>
            )}

            {login.isError && (
              <Alert variant="destructive" className="border-destructive/30 bg-destructive/5">
                <CircleAlertIcon />
                <AlertDescription className="text-destructive">{login.error.message}</AlertDescription>
              </Alert>
            )}

            <IconField
              id="username"
              label="Username"
              icon={<UserIcon />}
              placeholder="Enter username"
              autoComplete="username"
              autoFocus
              error={form.formState.errors.username?.message}
              {...form.register("username", { validate: (v) => v.trim() !== "" || "Enter your username." })}
            />

            <IconField
              id="password"
              type={showPassword ? "text" : "password"}
              label="Password"
              icon={<LockIcon />}
              placeholder="Enter password"
              autoComplete="current-password"
              error={form.formState.errors.password?.message}
              end={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className="text-muted-foreground hover:text-foreground"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                </Button>
              }
              {...form.register("password", { required: "Enter your password." })}
            />

            <Button type="submit" size="lg" className="mt-1 h-11 w-full text-sm" disabled={login.isPending}>
              {login.isPending ? <Loader2Icon className="animate-spin" /> : <LogInIcon />}
              {login.isPending ? "Signing in…" : "Sign in"}
            </Button>
          </form>

          <p className="mt-8 flex items-center gap-1.5 text-xs text-muted-foreground">
            <LockIcon className="size-3.5" />
            Authorised staff only · Activity is monitored
          </p>
        </div>
      </main>
    </div>
  )
}
