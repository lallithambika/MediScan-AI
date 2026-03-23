import { useMemo, useState } from "react"
import { Search, Filter, CalendarDays, ArrowRight } from "lucide-react"
import { useMediScanContext } from "../../context/MediScanContext"
import { LabTestsGrid } from "./LabTestsGrid"
import { LabTrendChart } from "./LabTrendChart"
import { LabAlertBanner } from "./LabAlertBanner"
import { LabAlertsPanel } from "./LabAlertsPanel"

export function LabRecordsPage() {
  const { labReports, labTests, labAlerts, dismissLabAlertHandler } = useMediScanContext()
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedPanel, setSelectedPanel] = useState("")
  const [statusFilter, setStatusFilter] = useState<"all" | "normal" | "low" | "high">("all")
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null)
  const [groupByPanel, setGroupByPanel] = useState(true)

  const filteredTests = useMemo(() => {
    return labTests
      .filter((test) => {
        if (statusFilter !== "all" && test.status !== statusFilter) return false
        if (selectedPanel && test.panel !== selectedPanel) return false
        if (searchTerm && !test.testName.toLowerCase().includes(searchTerm.toLowerCase())) return false
        if (dateFrom && test.observedAt && test.observedAt < dateFrom) return false
        if (dateTo && test.observedAt && test.observedAt > dateTo) return false
        return true
      })
      .sort((a, b) => {
        if (a.observedAt && b.observedAt) return b.observedAt.localeCompare(a.observedAt)
        return 0
      })
  }, [labTests, statusFilter, selectedPanel, searchTerm, dateFrom, dateTo])

  const selectedReport = selectedReportId && labReports.find((r) => r.id === selectedReportId)
  const reportTests = selectedReportId ? filteredTests.filter((t) => t.reportId === selectedReportId) : filteredTests

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white p-4">
      <div className="max-w-6xl mx-auto space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Lab Records & Analytics</h1>
            <p className="text-sm text-slate-600">Browse lab reports, filter tests, and monitor trends in one place.</p>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <CalendarDays className="w-4 h-4" />
            <span>{labReports.length} reports · {labTests.length} measurements</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          <div className="col-span-2 space-y-3">
            <div className="flex flex-wrap gap-2 items-center">
              <div className="flex items-center gap-2 border rounded px-2 py-1 bg-white">
                <Search className="w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search test names..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="outline-none text-sm"
                />
              </div>
              <select
                className="border rounded px-2 py-1 text-sm"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as "all" | "normal" | "low" | "high")}
              >
                <option value="all">All statuses</option>
                <option value="normal">Normal</option>
                <option value="low">Low</option>
                <option value="high">High</option>
              </select>
              <select
                className="border rounded px-2 py-1 text-sm"
                value={selectedPanel}
                onChange={(e) => setSelectedPanel(e.target.value)}
              >
                <option value="">All panels</option>
                <option value="blood_count">Blood Count</option>
                <option value="metabolic_panel">Metabolic Panel</option>
                <option value="lipid_profile">Lipid Profile</option>
                <option value="thyroid">Thyroid</option>
                <option value="liver">Liver</option>
                <option value="kidney">Kidney</option>
                <option value="cardiac">Cardiac</option>
              </select>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="border rounded px-2 py-1 text-sm"
              />
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="border rounded px-2 py-1 text-sm"
              />
              <button
                onClick={() => setGroupByPanel(!groupByPanel)}
                className={`px-3 py-1 rounded text-sm transition-colors ${
                  groupByPanel ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
                title="Toggle Grouping by Panel"
              >
                {groupByPanel ? "Ungroup" : "Group by Panel"}
              </button>
            </div>

            <LabAlertBanner tests={filteredTests} dismissible />
            <LabAlertsPanel labAlerts={labAlerts} onDismiss={dismissLabAlertHandler} />

            {groupByPanel ? (
              <div className="space-y-6">
                {(["blood_count", "metabolic_panel", "lipid_profile", "thyroid", "liver", "kidney", "cardiac", "other"] as const).map(panel => {
                  const testsInPanel = reportTests.filter(t => t.panel === panel)
                  if (testsInPanel.length === 0) return null
                  return (
                    <div key={panel} className="space-y-3">
                      <h2 className="text-lg font-bold text-slate-900 border-l-4 border-blue-500 pl-3 capitalize">
                        {panel.replace(/_/g, " ")}
                      </h2>
                      <LabTestsGrid
                        tests={testsInPanel}
                        onTestClick={(test) => {
                          setSearchTerm(test.testName)
                          setSelectedReportId(test.reportId)
                        }}
                      />
                    </div>
                  )
                })}
              </div>
            ) : (
              <LabTestsGrid
                tests={reportTests}
                onTestClick={(test) => {
                  setSearchTerm(test.testName)
                  setSelectedReportId(test.reportId)
                }}
              />
            )}
          </div>

          <aside className="space-y-3">
            <div className="rounded-lg border bg-white p-3">
              <h3 className="text-sm font-semibold text-slate-900">Reports</h3>
              <div className="space-y-2 mt-2 max-h-[360px] overflow-y-auto">
                {labReports.map((report) => (
                  <button
                    key={report.id}
                    onClick={() => setSelectedReportId(report.id)}
                    className={`w-full text-left rounded border p-2 text-xs ${
                      selectedReportId === report.id ? "bg-blue-50 border-blue-300" : "bg-white border-slate-200"
                    }`}
                  >
                    <div className="font-semibold text-slate-800">{report.fileName || "Untitled Report"}</div>
                    <div className="text-slate-500">{report.reportDate || report.createdAt.slice(0, 10)}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-lg border bg-white p-3">
              <h3 className="text-sm font-semibold text-slate-900 mb-3">Recent Trends</h3>
              <div className="space-y-4">
                {/* Dynamically show the first few high-impact tests or currently searched one */}
                {searchTerm && filteredTests.length > 0 ? (
                  <LabTrendChart tests={labTests} testName={searchTerm} height={200} />
                ) : (
                  <>
                    <LabTrendChart tests={labTests} testName="glucose" height={150} />
                    <LabTrendChart tests={labTests} testName="hemoglobin" height={150} />
                    <LabTrendChart tests={labTests} testName="cholesterol" height={150} />
                  </>
                )}
              </div>
            </div>
          </aside>
        </div>

        <div className="rounded-lg border bg-white p-3 flex items-center gap-2 text-xs text-slate-500">
          <Filter className="w-4 h-4" />
          <span>{filteredTests.length} tests match filters</span>
          <ArrowRight className="w-3 h-3" />
          <span>
            {reportTests.length} records shown from {selectedReport ? "selected report" : "all reports"}
          </span>
        </div>
      </div>
    </div>
  )
}
