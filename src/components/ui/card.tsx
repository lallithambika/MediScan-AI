import type { HTMLAttributes } from "react"
import { cn } from "../../lib/utils"

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div 
      className={cn(
        "rounded-2xl border border-gray-200 bg-white/70 backdrop-blur-md p-4 shadow-lg hover:shadow-xl hover:border-gray-300 transition-all duration-300",
        className
      )} 
      {...props} 
    />
  )
}

