import { CompassIcon } from "lucide-react"
import { Link } from "react-router"
import { EmptyState } from "@/components/states"
import { Button } from "@/components/ui/button"

export function NotFoundPage() {
  return (
    <EmptyState
      icon={<CompassIcon />}
      title="Page not found"
      description="That page doesn't exist or has moved."
      action={
        <Button asChild size="sm">
          <Link to="/">Back to dashboard</Link>
        </Button>
      }
    />
  )
}
