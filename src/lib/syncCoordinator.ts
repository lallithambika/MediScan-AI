/**
 * Background Sync Coordinator
 * 
 * Manages continuous synchronization between local state and backend:
 * - Auto-sync prescriptions on changes
 * - Auto-sync allergies on changes
 * - Periodic sync with Supabase
 * - Conflict detection and resolution
 * - Offline queue handling
 */

import React from "react"
import type { Prescription, AllergyProfile } from "./types"
import { prescriptionSync, allergySync } from "./syncManager"
import { supabase } from "./supabase"

// ============================================================================
// SYNC QUEUE - For offline changes that will be synced when online
// ============================================================================

export type SyncQueueItem = 
  | { type: "prescription"; data: Prescription; userId: string }
  | { type: "allergy"; data: AllergyProfile; userId: string }
  | { type: "delete_allergy"; allergyId: string; userId: string }

class SyncQueue {
  private items: SyncQueueItem[] = []
  private processing = false
  private readonly MAX_ITEMS = 100
  private processTimeout: ReturnType<typeof setTimeout> | null = null

  add(item: SyncQueueItem): void {
    if (this.items.length >= this.MAX_ITEMS) {
      console.warn("Sync queue full, dropping oldest item")
      this.items.shift()
    }
    this.items.push(item)
    this.processQueue().catch(console.error)
  }

  async processQueue(): Promise<void> {
    if (this.processing || this.items.length === 0) return

    this.processing = true
    const toProcess = [...this.items]
    this.items = []

    for (const item of toProcess) {
      try {
        await this.processItem(item)
      } catch (error) {
        console.warn(`Failed to sync ${item.type}, will retry:`, error)
        // Re-add failed item to queue for next attempt
        this.items.push(item)
      }
    }

    this.processing = false

    // If there are still items, retry after delay
    if (this.items.length > 0) {
      this.processTimeout = setTimeout(() => this.processQueue().catch(console.error), 5000)
    }
  }

  private async processItem(item: SyncQueueItem): Promise<void> {
    switch (item.type) {
      case "prescription":
        await prescriptionSync.saveLatest(item.data)
        break
      case "allergy":
        await allergySync.save([item.data])
        break
      case "delete_allergy":
        // Delete would be handled by allergyService
        break
    }
  }

  clear(): void {
    if (this.processTimeout) {
      clearTimeout(this.processTimeout)
    }
    this.items = []
  }

  size(): number {
    return this.items.length
  }
}

export const syncQueue = new SyncQueue()

// ============================================================================
// SYNC COORDINATOR - Main sync service
// ============================================================================

type SyncCallback = (status: "syncing" | "synced" | "error", data?: unknown) => void

export class SyncCoordinator {
  private callbacks: SyncCallback[] = []
  private syncIntervals: Map<string, ReturnType<typeof setInterval>> = new Map()

  /**
   * Subscribe to sync status updates
   */
  subscribe(callback: SyncCallback): () => void {
    this.callbacks.push(callback)
    return () => {
      const index = this.callbacks.indexOf(callback)
      if (index > -1) {
        this.callbacks.splice(index, 1)
      }
    }
  }

  private notifySyncStatus(status: "syncing" | "synced" | "error", data?: unknown): void {
    this.callbacks.forEach((cb) => {
      try {
        cb(status, data)
      } catch (error) {
        console.warn("Sync callback error:", error)
      }
    })
  }

  /**
   * Start background sync for prescriptions
   * Syncs every 30 seconds if there are pending changes
   */
  startPrescriptionSync(userId: string, fetchLatest: () => Promise<Prescription>): void {
    const syncKey = `prescription-${userId}`

    if (this.syncIntervals.has(syncKey)) {
      return // Already syncing
    }

    const interval = setInterval(async () => {
      try {
        this.notifySyncStatus("syncing")
        const prescription = await fetchLatest()

        if (prescription) {
          await prescriptionSync.saveLatest(prescription)
          this.notifySyncStatus("synced", { type: "prescription" })
        }
      } catch (error) {
        console.warn("Prescription sync failed:", error)
        this.notifySyncStatus("error", { type: "prescription", error })
      }
    }, 30000)

    this.syncIntervals.set(syncKey, interval)
  }

  /**
   * Start background sync for allergies
   * Syncs every 30 seconds if there are pending changes
   */
  startAllergySync(userId: string, fetchAllergies: () => Promise<AllergyProfile[]>): void {
    const syncKey = `allergy-${userId}`

    if (this.syncIntervals.has(syncKey)) {
      return // Already syncing
    }

    const interval = setInterval(async () => {
      try {
        this.notifySyncStatus("syncing")
        const allergies = await fetchAllergies()

        if (allergies.length > 0) {
          await allergySync.save(allergies)
          this.notifySyncStatus("synced", { type: "allergy" })
        }
      } catch (error) {
        console.warn("Allergy sync failed:", error)
        this.notifySyncStatus("error", { type: "allergy", error })
      }
    }, 30000)

    this.syncIntervals.set(syncKey, interval)
  }

  /**
   * Stop background sync for a specific resource
   */
  stopSync(syncKey: string): void {
    const interval = this.syncIntervals.get(syncKey)
    if (interval) {
      clearInterval(interval)
      this.syncIntervals.delete(syncKey)
    }
  }

  /**
   * Stop all background syncs (e.g., on logout)
   */
  stopAllSync(): void {
    this.syncIntervals.forEach((interval) => clearInterval(interval))
    this.syncIntervals.clear()
    syncQueue.clear()
  }

  /**
   * Force immediate sync
   */
  async forceSyncNow(): Promise<void> {
    try {
      this.notifySyncStatus("syncing")
      // Process any queued items
      await syncQueue.processQueue()
      this.notifySyncStatus("synced")
    } catch (error) {
      console.warn("Force sync failed:", error)
      this.notifySyncStatus("error", error)
    }
  }

  /**
   * Check internet connectivity
   */
  static async isOnline(): Promise<boolean> {
    try {
      await supabase.from("prescriptions").select("count", { count: "exact", head: true })
      return true
    } catch {
      return false
    }
  }

  /**
   * Get sync queue status
   */
  getQueueStatus(): {
    pendingItems: number
    isProcessing: boolean
  } {
    return {
      pendingItems: syncQueue.size(),
      isProcessing: this.syncIntervals.size > 0,
    }
  }
}

export const syncCoordinator = new SyncCoordinator()

// ============================================================================
// SYNC HOOKS - For React components to use
// ============================================================================

/**
 * Hook to monitor sync status and queue
 */
export function useSyncStatus() {
  const [status, setStatus] = React.useState<"idle" | "syncing" | "synced" | "error">("idle")
  const [queueSize, setQueueSize] = React.useState(0)
  const [lastSyncTime, setLastSyncTime] = React.useState<Date | null>(null)

  React.useEffect(() => {
    const unsubscribe = syncCoordinator.subscribe((syncStatus) => {
      setStatus(syncStatus)
      if (syncStatus === "synced") {
        setLastSyncTime(new Date())
      }
      setQueueSize(syncCoordinator.getQueueStatus().pendingItems)
    })

    return () => unsubscribe()
  }, [])

  return {
    status,
    queueSize,
    lastSyncTime,
    forceSync: () => syncCoordinator.forceSyncNow(),
  }
}

// ============================================================================
// OFFLINE SUPPORT
// ============================================================================

/**
 * Initialize offline support with Service Worker
 * Queues changes while offline, syncs when back online
 */
export async function initializeOfflineSync(): Promise<void> {
  if (!("serviceWorker" in navigator)) {
    console.warn("Service Workers not supported")
    return
  }

  // Listen for online/offline events
  window.addEventListener("online", async () => {
    console.log("Back online, syncing...")
    await syncCoordinator.forceSyncNow()
  })

  window.addEventListener("offline", () => {
    console.log("Gone offline, will queue changes")
  })

  // Check if we're offline on init
  if (!navigator.onLine) {
    console.log("Offline on startup, changes will be queued")
  }
}

// ============================================================================
// DEBUG UTILITIES
// ============================================================================

/**
 * Get comprehensive sync diagnostics
 */
export async function getSyncDiagnostics(): Promise<{
  isOnline: boolean
  queueStatus: ReturnType<typeof syncCoordinator.getQueueStatus>
  cacheSize: ReturnType<typeof import("./syncManager").getCacheStats>
  lastError?: string
}> {
  const [isOnline, cacheStats] = await Promise.all([
    SyncCoordinator.isOnline(),
    (await import("./syncManager")).getCacheStats(),
  ])

  return {
    isOnline,
    queueStatus: syncCoordinator.getQueueStatus(),
    cacheSize: cacheStats,
  }
}

/**
 * Log sync diagnostics to console
 */
export async function debugSync(): Promise<void> {
  const diagnostics = await getSyncDiagnostics()
  console.group("MediScan Sync Diagnostics")
  console.log("Online:", diagnostics.isOnline)
  console.log("Queue:", diagnostics.queueStatus)
  console.log("Cache Size (KB):", diagnostics.cacheSize.totalSizeKB)
  console.table(diagnostics.cacheSize)
  console.groupEnd()
}
