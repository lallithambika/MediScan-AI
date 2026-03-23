import type { HTMLAttributes } from "react"
import { cn } from "../../lib/utils"

export function Alert({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900", className)}
      {...props}
    />
  )
}
