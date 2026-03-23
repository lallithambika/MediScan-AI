import type { ButtonHTMLAttributes } from "react"
import { cn } from "../../lib/utils"

export function Button({ className, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md hover:shadow-lg hover:scale-105 hover:from-blue-600 hover:to-blue-700 transition-all duration-300 disabled:cursor-not-allowed disabled:opacity-50 disabled:scale-100",
        className,
      )}
      {...props}
    />
  )
}
