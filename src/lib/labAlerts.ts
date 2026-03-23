import type { LabAlert, LabTest } from "./types"

export function getLabAlerts(tests: LabTest[], previousAlerts: LabAlert[] = []): LabAlert[] {
  const newAlerts: LabAlert[] = []

  tests.forEach((test) => {
    if (!test.id || !test.reportId) return

    if (test.status === "high" || test.status === "low") {
      const exists = previousAlerts.some((alert) => alert.testId === test.id && alert.type === test.status && !alert.dismissed)
      if (!exists) {
        newAlerts.push({
          id: `lab_${test.id}_${test.status}`,
          reportId: test.reportId,
          testId: test.id,
          testName: test.testName,
          type: test.status,
          message: `Lab test ${test.testName} is ${test.status} (${test.value}${test.unit ? ` ${test.unit}` : ""})`,
          severity: test.status === "high" ? "critical" : "warning",
          timestamp: new Date().toISOString(),
          dismissed: false,
        })
      }
    } else if (test.status === "invalid") {
      const exists = previousAlerts.some((alert) => alert.testId === test.id && alert.type === "invalid" && !alert.dismissed)
      if (!exists) {
        newAlerts.push({
          id: `lab_${test.id}_invalid`,
          reportId: test.reportId,
          testId: test.id,
          testName: test.testName,
          type: "invalid",
          message: `Lab test ${test.testName} could not be interpreted properly.`,
          severity: "warning",
          timestamp: new Date().toISOString(),
          dismissed: false,
        })
      }
    }
  })

  return newAlerts
}

export function dismissLabAlert(alerts: LabAlert[], alertId: string): LabAlert[] {
  return alerts.map((a) => (a.id === alertId ? { ...a, dismissed: true } : a))
}

export function clearOldDismissedLabAlerts(alerts: LabAlert[], hoursOld: number = 24): LabAlert[] {
  const threshold = new Date(Date.now() - hoursOld * 60 * 60 * 1000)
  return alerts.filter((a) => !a.dismissed || new Date(a.timestamp) >= threshold)
}
