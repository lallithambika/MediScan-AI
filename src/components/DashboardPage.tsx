/**
 * Dashboard Page Component
 * Analytics and prescription overview for authenticated users
 */

import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  LogOut,
  Plus,
  FileText,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  Calendar,
  Bell,
  Download,
} from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { useMediScanContext } from '../context/MediScanContext'
import { Card } from './ui/card'
import { Button } from './ui/button'
import { ExpiryAlertPanel } from './mediscan/ExpiryAlertPanel'
import { ExpiryDatePicker } from './mediscan/ExpiryDatePicker'
import { exportPrescriptionAsPDF } from '../lib/pdfExportService'
import { getExpirySummary } from '../lib/expiryUtils'
import { fetchPrescriptionHistory } from '../lib/prescriptionService'
import { PrescriptionInsights } from './dashboard/PrescriptionInsights'
import { AdherenceChart } from './dashboard/AdherenceChart'
import { MedicineFrequencyChart } from './dashboard/MedicineFrequencyChart'
import { DrugInteractionSummary } from './dashboard/DrugInteractionSummary'
import { ComprehensiveLabDashboard } from './dashboard/ComprehensiveLabDashboard'

export function DashboardPage() {
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const { history, currentPrescription, setMedicineExpiry, conflicts, labTests } = useMediScanContext()
  const [stats, setStats] = useState({
    total: 0,
    successful: 0,
    failed: 0,
    successRate: 0,
  })
  const [showExportNotice, setShowExportNotice] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [selectedMedicineId, setSelectedMedicineId] = useState<string>('')
  const [liveHistoryCount, setLiveHistoryCount] = useState<number | null>(null)

  useEffect(() => {
    const loadDashboardStats = async () => {
      try {
        const liveHistory = await fetchPrescriptionHistory()
        setLiveHistoryCount(liveHistory.length)
        const successful = liveHistory.filter((p) => p.medicines && p.medicines.length > 0).length
        const total = liveHistory.length
        const successRate = total > 0 ? Math.round((successful / total) * 100) : 0
        setStats({
          total,
          successful,
          failed: total - successful,
          successRate,
        })
      } catch {
        setLiveHistoryCount(null)
      }
    }
    void loadDashboardStats()
  }, [])

  useEffect(() => {
    // Calculate stats from history
    if (history && history.length > 0) {
      const successful = history.filter((p) => p.medicines && p.medicines.length > 0)
        .length
      const total = history.length
      const successRate = total > 0 ? Math.round((successful / total) * 100) : 0

      setStats({
        total,
        successful,
        failed: total - successful,
        successRate,
      })
    }
  }, [history])

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  const handleExportPDF = () => {
    if (!currentPrescription) return
    const analytics = {
      adherencePercent: 0,
      streak: 0,
      remainingDays: 0,
      totalMedicines: currentPrescription.medicines.length,
      alerts: [],
      warnings: [],
      sideEffects: [],
    }
    try {
      exportPrescriptionAsPDF(currentPrescription, analytics)
      setShowExportNotice(true)
      setTimeout(() => setShowExportNotice(false), 3000)
    } catch (error) {
      console.error('PDF export failed:', error)
    }
  }

  const handleExportNotifications = () => {
    const expirySummary = currentPrescription ? getExpirySummary(currentPrescription.medicines) : null
    navigate('/schedule', { 
      state: { 
        showAlerts: true,
        expirySummary
      } 
    })
  }

  const recentPrescriptions = history?.slice(0, 5) || []

  return (
    <div className="p-4 md:px-8 md:py-6 pb-20">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-slate-900">
              Welcome back, {user?.user_metadata?.full_name?.split(' ')[0] || 'User'}
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Track your medication history and analytics
            </p>
          </div>

          <Button
            onClick={handleLogout}
            className="gap-2 bg-red-500 hover:bg-red-600 text-white"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Logout</span>
          </Button>
        </div>

        {/* New Prescription CTA */}
        <Button
          onClick={() => navigate('/upload')}
          className="w-full gap-2 justify-center py-6 text-base"
        >
          <Plus className="h-5 w-5" />
          Scan New Prescription
        </Button>

        {/* Feature Badge - Milestone Achievements */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <Card className="p-3 bg-gradient-to-br from-purple-50 to-white border-purple-200 text-center">
            <div className="text-2xl mb-1">🔔</div>
            <p className="text-xs font-bold text-purple-900">Push Alerts</p>
            <p className="text-xs text-purple-700">Scheduled & Notifications</p>
          </Card>
          <Card className="p-3 bg-gradient-to-br from-blue-50 to-white border-blue-200 text-center">
            <div className="text-2xl mb-1">📊</div>
            <p className="text-xs font-bold text-blue-900">PDF Reports</p>
            <p className="text-xs text-blue-700">Analytics & Adherence</p>
          </Card>
          <Card className="p-3 bg-gradient-to-br from-green-50 to-white border-green-200 text-center">
            <div className="text-2xl mb-1">⏰</div>
            <p className="text-xs font-bold text-green-900">Expiry Track</p>
            <p className="text-xs text-green-700">151+ Medicines</p>
          </Card>
        </div>

        {/* Stats Grid */}
        <p className="text-xs text-slate-500">*Based on processed prescriptions</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Total Prescriptions */}
          <Card className="space-y-2">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-slate-600 uppercase tracking-wide">Total Scanned</p>
                <p className="text-3xl font-bold text-slate-900 mt-1">{stats.total}</p>
              </div>
              <div className="p-2 bg-blue-100 rounded-lg">
                <FileText className="h-5 w-5 text-blue-600" />
              </div>
            </div>
          </Card>

          {/* Success Rate */}
          <Card className="space-y-2">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-slate-600 uppercase tracking-wide">Success Rate</p>
                <p className="text-3xl font-bold text-green-600 mt-1">{stats.successRate}%</p>
              </div>
              <div className="p-2 bg-green-100 rounded-lg">
                <CheckCircle2 className="h-5 w-5 text-green-600" />
              </div>
            </div>
          </Card>

          {/* Successful Extractions */}
          <Card className="space-y-2">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-slate-600 uppercase tracking-wide">Successful</p>
                <p className="text-3xl font-bold text-slate-900 mt-1">{stats.successful}</p>
              </div>
              <div className="p-2 bg-green-100 rounded-lg">
                <TrendingUp className="h-5 w-5 text-green-600" />
              </div>
            </div>
          </Card>

          {/* Failed Extractions */}
          <Card className="space-y-2">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-slate-600 uppercase tracking-wide">Failed</p>
                <p className="text-3xl font-bold text-red-600 mt-1">{stats.failed}</p>
              </div>
              <div className="p-2 bg-red-100 rounded-lg">
                <AlertCircle className="h-5 w-5 text-red-600" />
              </div>
            </div>
          </Card>
        </div>
        {(liveHistoryCount === 0 && stats.total === 0) ? (
          <Card className="text-center text-sm text-slate-500">No data yet</Card>
        ) : null}
        <PrescriptionInsights currentPrescription={currentPrescription} conflicts={conflicts} />

        {/* Advanced Visualizations Section */}
        {currentPrescription && currentPrescription.medicines.length > 0 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Adherence Chart */}
              <AdherenceChart medicines={currentPrescription.medicines} />

              {/* Medicine Frequency Distribution */}
              <MedicineFrequencyChart medicines={currentPrescription.medicines} />
            </div>

            {/* Drug Interaction Summary */}
            <DrugInteractionSummary conflicts={conflicts} />
          </div>
        )}

        {/* Comprehensive Lab Dashboard */}
        {labTests && labTests.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-lg font-bold text-slate-900">Lab Results & Trends</h2>
            <ComprehensiveLabDashboard tests={labTests} />
          </div>
        )}

        {/* Action Buttons - Features */}
        {currentPrescription && currentPrescription.medicines.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <Button
              onClick={handleExportPDF}
              className="gap-2 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700"
            >
              <Download className="h-4 w-4" />
              Export PDF Report
            </Button>
            <Button
              onClick={handleExportNotifications}
              className="gap-2 bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600"
            >
              <Bell className="h-4 w-4" />
              View Alerts
            </Button>
          </div>
        )}

        {/* Export Success Notice */}
        {showExportNotice && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-3">
            <p className="text-sm font-medium text-green-800">✅ PDF exported successfully!</p>
          </div>
        )}

        {/* Expiry Status Panel - New Milestone 3 Feature */}
        {currentPrescription && currentPrescription.medicines.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Calendar className="h-5 w-5 text-green-600" />
              Medicine Expiry Status
            </h2>
            <ExpiryAlertPanel 
              medicines={currentPrescription.medicines}
              onMedicineClick={(medicineId) => {
                setSelectedMedicineId(medicineId)
                setPickerOpen(true)
              }}
            />
          </div>
        )}
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">Recent Prescriptions</h2>
            {stats.total > 5 && (
              <button
                onClick={() => navigate('/history')}
                className="text-sm text-blue-600 hover:underline font-medium"
              >
                View all →
              </button>
            )}
          </div>

          {recentPrescriptions.length > 0 ? (
            <div className="space-y-3">
              {recentPrescriptions.map((prescription, idx) => (
                <div
                  key={idx}
                  className="border border-slate-200 rounded-lg p-3 hover:border-blue-300 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-medium text-slate-900">
                        {prescription.medicines && prescription.medicines.length > 0
                          ? `${prescription.medicines.length} medicine${
                              prescription.medicines.length !== 1 ? 's' : ''
                            }`
                          : 'Manual entry'}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <Calendar className="h-4 w-4 text-slate-400" />
                        <p className="text-xs text-slate-600">
                          {prescription.uploadDate
                            ? new Date(prescription.uploadDate).toLocaleDateString()
                            : 'Date unknown'}
                        </p>
                      </div>
                    </div>
                    <div
                      className={`px-2 py-1 rounded text-xs font-medium ${
                        prescription.medicines && prescription.medicines.length > 0
                          ? 'bg-green-100 text-green-700'
                          : 'bg-blue-100 text-blue-700'
                      }`}
                    >
                      {prescription.medicines && prescription.medicines.length > 0
                        ? '✓ Success'
                        : 'Manual'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-6">
              <FileText className="h-8 w-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm text-slate-600">No prescriptions yet</p>
              <button
                onClick={() => navigate('/upload')}
                className="text-sm text-blue-600 hover:underline font-medium mt-2"
              >
                Scan your first prescription
              </button>
            </div>
          )}
        </Card>

        {/* User Info Card */}
        <Card className="space-y-4 border-slate-200">
          <div>
            <p className="text-xs text-slate-600 uppercase tracking-wide">Account</p>
            <p className="font-medium text-slate-900 mt-1">{user?.email}</p>
          </div>
          <button
            onClick={() => navigate('/settings')}
            className="text-sm text-blue-600 hover:underline font-medium"
          >
            View account settings →
          </button>
        </Card>

        {/* Expiry Date Picker Modal */}
        {selectedMedicineId && currentPrescription && (
          <ExpiryDatePicker
            medicineId={selectedMedicineId}
            medicineName={currentPrescription.medicines.find(m => m.id === selectedMedicineId)?.name || ''}
            currentExpiryDate={currentPrescription.medicines.find(m => m.id === selectedMedicineId)?.expiryDate}
            onExpiryDateChange={(id, date) => {
              setMedicineExpiry(id, date)
              setPickerOpen(false)
            }}
            isOpen={pickerOpen}
            onClose={() => {
              setPickerOpen(false)
              setSelectedMedicineId('')
            }}
          />
        )}
      </div>
    </div>
  )
}
