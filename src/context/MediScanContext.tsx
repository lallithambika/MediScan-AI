import { createContext, useContext } from "react"
import type { ReactNode } from "react"
import { useMediScan, type UseMediScanReturn } from "../hooks/useMediScan"

const MediScanContext = createContext<UseMediScanReturn | null>(null)

export function MediScanProvider({ userId, children }: { userId?: string; children: ReactNode }) {
  const store = useMediScan(userId)
  return <MediScanContext.Provider value={store}>{children}</MediScanContext.Provider>
}

export function useMediScanContext(): UseMediScanReturn {
  const context = useContext(MediScanContext)
  if (!context) {
    throw new Error("useMediScanContext must be used inside MediScanProvider.")
  }
  return context
}
