/**
 * PDF Export Service
 * Exports prescription with comprehensive analytics to PDF
 * Includes adherence tracking, drug interactions, and medication warnings
 */

import jsPDF from 'jspdf'
import type { Prescription, Medicine, MedicineAlert } from './types'

export interface PDFExportOptions {
  includeAnalytics?: boolean
  includeSchedule?: boolean
  includeWarnings?: boolean
  includeInteractions?: boolean
  includeTips?: boolean
  filename?: string
}

export interface PrescriptionAnalytics {
  adherencePercent: number
  streak: number
  remainingDays: number
  totalMedicines: number
  alerts?: MedicineAlert[]
  warnings?: string[]
  sideEffects?: { medicine: string; effects: string[] }[]
}

/**
 * Generate PDF from prescription data with enhanced analytics
 */
export async function exportPrescriptionAsPDF(
  prescription: Prescription,
  analytics?: PrescriptionAnalytics,
  options: PDFExportOptions = {}
) {
  const {
    includeAnalytics = true,
    includeSchedule = true,
    includeWarnings = true,
    includeInteractions = true,
    includeTips = true,
    filename = `prescription-${new Date().toISOString().split('T')[0]}.pdf`,
  } = options

  // Create PDF
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  })

  const pageHeight = doc.internal.pageSize.getHeight()
  const pageWidth = doc.internal.pageSize.getWidth()
  const margin = 15
  const contentWidth = pageWidth - 2 * margin
  let yPos = margin

  // Helper functions
  const addLine = (x1: number, y1: number, x2: number, y2: number, color: [number, number, number] = [200, 200, 200]) => {
    doc.setDrawColor(color[0], color[1], color[2])
    doc.line(x1, y1, x2, y2)
  }

  const checkPageBreak = (space: number) => {
    if (yPos + space > pageHeight - margin - 10) {
      doc.addPage()
      yPos = margin
    }
  }

  const addSectionTitle = (title: string) => {
    checkPageBreak(8)
    doc.setFontSize(12)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(0, 102, 204)
    doc.text(title, margin, yPos)
    addLine(margin, yPos + 1.5, pageWidth - margin, yPos + 1.5, [0, 102, 204])
    yPos += 7
  }

  // Header
  checkPageBreak(20)
  doc.setFontSize(24)
  doc.setTextColor(0, 102, 204)
  doc.setFont('helvetica', 'bold')
  doc.text('MediScan AI', margin, yPos)
  doc.setFontSize(10)
  doc.setTextColor(100, 100, 100)
  doc.setFont('helvetica', 'normal')
  doc.text('Smart Healthcare Assistant & Medication Manager', margin, yPos + 7)
  yPos += 15

  // Separator line
  addLine(margin, yPos, pageWidth - margin, yPos, [0, 102, 204])
  yPos += 5

  // Title
  doc.setFontSize(16)
  doc.setTextColor(0, 0, 0)
  doc.setFont('helvetica', 'bold')
  doc.text('Prescription & Adherence Report', margin, yPos)
  yPos += 8

  // Date
  doc.setFontSize(9)
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(100, 100, 100)
  doc.text(`Generated: ${new Date().toLocaleString()}`, margin, yPos)
  yPos += 6

  if (prescription.uploadDate) {
    doc.text(`Prescription Date: ${new Date(prescription.uploadDate).toLocaleDateString()}`, margin, yPos)
    yPos += 6
  }
  yPos += 4

  // Prescription Details Section
  addSectionTitle('Patient & Prescription Information')

  // Details grid
  doc.setFontSize(9)
  doc.setTextColor(100, 100, 100)

  if (prescription.doctorName) {
    doc.setFont('helvetica', 'bold')
    doc.text('Doctor:', margin, yPos)
    doc.setFont('helvetica', 'normal')
    doc.text(prescription.doctorName, margin + 35, yPos)
    yPos += 6
  }

  if (prescription.patientName) {
    doc.setFont('helvetica', 'bold')
    doc.text('Patient:', margin, yPos)
    doc.setFont('helvetica', 'normal')
    doc.text(prescription.patientName, margin + 35, yPos)
    yPos += 6
  }

  doc.setFont('helvetica', 'bold')
  doc.text('Total Medicines:', margin, yPos)
  doc.setFont('helvetica', 'normal')
  doc.text(`${prescription.medicines?.length || 0}`, margin + 35, yPos)
  yPos += 8

  // Medicines Section
  addSectionTitle('Medicines')

  const medicines = prescription.medicines || []
  if (medicines.length === 0) {
    doc.setFontSize(9)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(150, 150, 150)
    doc.text('No medicines found in prescription', margin, yPos)
    yPos += 6
  } else {
    medicines.forEach((medicine: Medicine, index: number) => {
      checkPageBreak(14)

      // Medicine card background
      doc.setFillColor(240, 245, 255)
      doc.rect(margin + 1, yPos - 2, contentWidth - 2, 11, 'F')

      doc.setFontSize(10)
      doc.setFont('helvetica', 'bold')
      doc.setTextColor(0, 0, 0)
      doc.text(`${index + 1}. ${medicine.name}`, margin + 3, yPos)

      doc.setFontSize(8)
      doc.setFont('helvetica', 'normal')
      doc.setTextColor(60, 60, 60)
      
      // Split medicine info across lines
      yPos += 3
      const infoLine1 = `Dosage: ${medicine.dosage}`
      const infoLine2 = `Frequency: ${medicine.frequency}`
      
      doc.text(infoLine1, margin + 3, yPos)
      yPos += 3
      doc.text(infoLine2, margin + 3, yPos)

      // Status badge and source
      const isVerified = medicine.verificationStatus === 'verified'
      const isUncertain = medicine.verificationStatus === 'uncertain'
      
      const statusColor = isVerified ? [0, 150, 50] : (isUncertain ? [200, 150, 0] : [200, 0, 0])
      doc.setTextColor(statusColor[0], statusColor[1], statusColor[2])
      doc.setFont('helvetica', 'bold')
      
      let statusText = medicine.verificationStatus === 'verified' ? '✓ Verified' : 
                      (medicine.verificationStatus === 'uncertain' ? '? Uncertain' : '⚠ Not Found')
      
      if (medicine.validationSource) {
        statusText += ` (${medicine.validationSource})`
      }
      
      doc.text(statusText, contentWidth - 45, yPos - 3, { align: 'right' })

      // Confidence score if available
      if (medicine.validationConfidenceScore) {
        doc.setFontSize(7)
        doc.setFont('helvetica', 'normal')
        doc.setTextColor(120, 120, 120)
        doc.text(`${medicine.validationConfidenceScore}% match`, contentWidth - 45, yPos + 1, { align: 'right' })
      }

      // Expiry info if available
      if (medicine.expiryDate) {
        yPos += 2
        doc.setFontSize(8)
        doc.setTextColor(180, 50, 50)
        doc.text(`⚠ Expires: ${new Date(medicine.expiryDate).toLocaleDateString()}`, margin + 3, yPos)
      }

      yPos += 10
    })
  }

  // Analytics Section
  if (includeAnalytics && analytics) {
    yPos += 2
    addSectionTitle('Adherence & Health Analytics')

    // Three-column analytics display
    const colWidth = (contentWidth - 4) / 3
    const baseY = yPos

    // Column 1: Adherence
    doc.setFillColor(220, 240, 255)
    doc.rect(margin, baseY - 1, colWidth, 14, 'F')
    doc.setFontSize(8)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(0, 102, 204)
    doc.text('Adherence Rate', margin + 2, baseY + 2)
    doc.setFontSize(14)
    doc.setTextColor(0, 170, 51)
    doc.text(`${analytics.adherencePercent}%`, margin + 2, baseY + 9)

    // Column 2: Current Streak
    doc.setFillColor(255, 245, 220)
    doc.rect(margin + colWidth + 1, baseY - 1, colWidth, 14, 'F')
    doc.setFontSize(8)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(255, 153, 0)
    doc.text('Current Streak', margin + colWidth + 3, baseY + 2)
    doc.setFontSize(14)
    doc.text(`${analytics.streak}d 🔥`, margin + colWidth + 3, baseY + 9)

    // Column 3: Remaining Days
    doc.setFillColor(220, 255, 220)
    doc.rect(margin + 2 * colWidth + 2, baseY - 1, colWidth, 14, 'F')
    doc.setFontSize(8)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(0, 170, 51)
    doc.text('Duration Left', margin + 2 * colWidth + 4, baseY + 2)
    doc.setFontSize(14)
    doc.text(`${analytics.remainingDays}d`, margin + 2 * colWidth + 4, baseY + 9)

    yPos = baseY + 16
  }

  // Critical Warnings Section
  if (includeWarnings && medicines.length > 0) {
    const expiredMedicines = medicines.filter(m => m.expiryDate && new Date(m.expiryDate) < new Date())
    if (expiredMedicines.length > 0 || analytics?.warnings?.length) {
      addSectionTitle('⚠ Important Warnings')
      
      if (expiredMedicines.length > 0) {
        expiredMedicines.forEach(med => {
          doc.setFontSize(9)
          doc.setFont('helvetica', 'bold')
          doc.setTextColor(200, 0, 0)
          doc.text(`EXPIRED MEDICATION: ${med.name} (Expired: ${new Date(med.expiryDate!).toLocaleDateString()})`, margin, yPos)
          yPos += 5
        })
      }

      analytics?.warnings?.forEach(warning => {
        checkPageBreak(4)
        doc.setFontSize(8)
        doc.setTextColor(100, 50, 50)
        const wrappedText = doc.splitTextToSize(`• ${warning}`, contentWidth - 3)
        doc.text(wrappedText, margin + 2, yPos)
        yPos += wrappedText.length * 3 + 2
      })
      yPos += 2
    }
  }

  // Drug Interactions Section
  if (includeInteractions && analytics?.alerts?.length) {
    const interactionAlerts = analytics.alerts.filter(a => a.type === 'conflict')
    if (interactionAlerts.length > 0) {
      addSectionTitle('⚠ Drug Interactions Alert')

      interactionAlerts.forEach(alert => {
        checkPageBreak(5)
        doc.setFontSize(8)
        doc.setTextColor(200, 100, 0)
        const wrappedText = doc.splitTextToSize(`• ${alert.message}`, contentWidth - 3)
        doc.text(wrappedText, margin + 2, yPos)
        yPos += wrappedText.length * 3 + 1
      })
      yPos += 2
    }
  }

  // Schedule Section (if requested)
  if (includeSchedule && medicines.length > 0) {
    addSectionTitle('Daily Medicine Schedule')

    const timeSlots = ['morning', 'afternoon', 'night']
    const timeLabels: { [key: string]: string } = {
      morning: '🌅 Morning (9:00 AM)',
      afternoon: '☀️ Afternoon (2:00 PM)',
      night: '🌙 Evening (9:00 PM)',
    }

    timeSlots.forEach(slot => {
      const slotsForTime = medicines.filter(m => m.schedule?.includes(slot as any))
      if (slotsForTime.length > 0) {
        checkPageBreak(5 + slotsForTime.length * 3)
        doc.setFontSize(9)
        doc.setFont('helvetica', 'bold')
        doc.setTextColor(0, 102, 204)
        doc.text(timeLabels[slot], margin, yPos)
        yPos += 4

        slotsForTime.forEach(medicine => {
          doc.setFontSize(8)
          doc.setFont('helvetica', 'normal')
          doc.setTextColor(60, 60, 60)
          doc.text(`  • ${medicine.name} - ${medicine.dosage}`, margin + 2, yPos)
          yPos += 3
        })
        yPos += 2
      }
    })
  }

  // Tips Section
  if (includeTips) {
    addSectionTitle('💡 Medication Tips')

    const tips = [
      'Take medicines at the same time each day for better adherence',
      'Set reminders on your phone or use MediScan alerts',
      'Store medicines in a cool, dry place away from sunlight',
      'Never skip doses without consulting your doctor',
      'Report any side effects to your healthcare provider',
      'Keep this report with you during doctor visits',
    ]

    tips.forEach(tip => {
      checkPageBreak(3)
      doc.setFontSize(8)
      doc.setTextColor(60, 60, 60)
      const wrappedText = doc.splitTextToSize(`• ${tip}`, contentWidth - 3)
      doc.text(wrappedText, margin + 1, yPos)
      yPos += wrappedText.length * 2.5 + 1
    })
  }

  // Footer
  checkPageBreak(10)
  yPos = pageHeight - 12
  addLine(margin, yPos, pageWidth - margin, yPos, [200, 200, 200])
  doc.setFontSize(8)
  doc.setTextColor(150, 150, 150)
  doc.setFont('helvetica', 'normal')
  doc.text(
    'DISCLAIMER: This is an auto-generated report from MediScan AI. Always consult with your healthcare provider before making any medication changes.',
    margin,
    yPos + 3,
    { maxWidth: contentWidth, align: 'center' }
  )

  // Save PDF
  doc.save(filename)
  return filename
}

/**
 * Export multiple prescriptions as a single comprehensive PDF
 */
export async function exportMultiplePrescriptionsAsPDF(
  prescriptions: Prescription[],
  allAnalytics: PrescriptionAnalytics[] = [],
  filename = `prescriptions-${new Date().toISOString().split('T')[0]}.pdf`
) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  })

  const pageHeight = doc.internal.pageSize.getHeight()
  const pageWidth = doc.internal.pageSize.getWidth()
  const margin = 15
  const contentWidth = pageWidth - 2 * margin
  let yPos = margin
  let isFirstPage = true

  const checkPageBreak = (space: number) => {
    if (yPos + space > pageHeight - margin - 10) {
      doc.addPage()
      yPos = margin
      return true
    }
    return false
  }

  // Title Page
  doc.setFontSize(28)
  doc.setTextColor(0, 102, 204)
  doc.setFont('helvetica', 'bold')
  doc.text('MediScan AI', margin, yPos + 40)
  yPos += 50

  doc.setFontSize(18)
  doc.text('Comprehensive Prescription History', margin, yPos)
  yPos += 15

  doc.setFontSize(12)
  doc.setTextColor(100, 100, 100)
  doc.setFont('helvetica', 'normal')
  doc.text(`Generated: ${new Date().toLocaleString()}`, margin, yPos)
  yPos += 8
  doc.text(`Total Prescriptions: ${prescriptions.length}`, margin, yPos)
  yPos += 8

  const totalMedicines = prescriptions.reduce((sum, p) => sum + (p.medicines?.length || 0), 0)
  doc.text(`Total Medicines: ${totalMedicines}`, margin, yPos)

  // Summary Statistics
  if (allAnalytics.length > 0) {
    checkPageBreak(20)
    
    const avgAdherence = Math.round(
      allAnalytics.reduce((sum, a) => sum + a.adherencePercent, 0) / allAnalytics.length
    )
    const maxStreak = Math.max(...allAnalytics.map(a => a.streak))

    doc.setFontSize(10)
    doc.setTextColor(50, 50, 50)
    doc.text(`Average Adherence: ${avgAdherence}%`, margin, yPos + 15)
    doc.text(`Best Streak: ${maxStreak} days`, margin, yPos + 22)
  }

  // Prescriptions
  prescriptions.forEach((prescription, index) => {
    if (!isFirstPage) {
      doc.addPage()
    }
    isFirstPage = false

    yPos = margin

    // Prescription header
    doc.setFontSize(14)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(0, 102, 204)
    doc.text(
      `Prescription ${index + 1} – ${new Date(prescription.uploadDate || new Date()).toLocaleDateString()}`,
      margin,
      yPos
    )
    yPos += 8

    // Details
    doc.setFontSize(9)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(100, 100, 100)

    if (prescription.doctorName) {
      doc.text(`Doctor: ${prescription.doctorName}`, margin, yPos)
      yPos += 5
    }
    if (prescription.patientName) {
      doc.text(`Patient: ${prescription.patientName}`, margin, yPos)
      yPos += 5
    }

    yPos += 3

    // Medicines list
    doc.setFontSize(8)
    doc.setTextColor(60, 60, 60)
    prescription.medicines?.forEach((medicine, idx) => {
      if (checkPageBreak(4)) {
        doc.setFontSize(8)
      }
      doc.text(
        `${idx + 1}. ${medicine.name} – ${medicine.dosage} – ${medicine.frequency}`,
        margin + 2,
        yPos
      )
      yPos += 4
    })

    // Analytics for this prescription
    const analytics = allAnalytics[index]
    if (analytics) {
      yPos += 3
      checkPageBreak(10)

      doc.setFontSize(8)
      doc.setFont('helvetica', 'bold')
      doc.setTextColor(0, 102, 204)
      doc.text('Adherence Stats:', margin, yPos)
      yPos += 4

      doc.setFont('helvetica', 'normal')
      doc.setTextColor(60, 60, 60)
      doc.text(`• Adherence: ${analytics.adherencePercent}%`, margin + 2, yPos)
      yPos += 3
      doc.text(`• Streak: ${analytics.streak} days`, margin + 2, yPos)
      yPos += 3
      doc.text(`• Remaining: ${analytics.remainingDays} days`, margin + 2, yPos)
    }
  })

  // Final disclaimer page
  doc.addPage()
  yPos = pageHeight / 2 - 30

  doc.setFontSize(14)
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(200, 50, 50)
  doc.text('IMPORTANT DISCLAIMER', pageWidth / 2, yPos, { align: 'center' })
  yPos += 10

  doc.setFontSize(9)
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(50, 50, 50)

  const disclaimer = [
    'This report is auto-generated by MediScan AI and is for informational purposes only.',
    '',
    'This is NOT a substitute for professional medical advice, diagnosis, or treatment.',
    '',
    'Always consult with your healthcare provider before making any changes to your medication regimen.',
    '',
    'In case of emergency or severe symptoms, seek immediate medical attention.',
    '',
    'MediScan AI developers are not liable for any adverse effects or outcomes related to medication use.',
  ]

  disclaimer.forEach(line => {
    const wrappedText = doc.splitTextToSize(line, contentWidth - 4)
    doc.text(wrappedText, margin + 2, yPos)
    yPos += wrappedText.length * 4 + 2
  })

  doc.save(filename)
  return filename
}

/**
 * Quick export as CSV for spreadsheet programs
 */
export function exportPrescriptionAsCSV(
  prescription: Prescription,
  filename = `prescription-${new Date().toISOString().split('T')[0]}.csv`
): void {
  let csv = 'Medicine Name,Dosage,Frequency,Verification Status,Expiry Date\n'

  prescription.medicines?.forEach(medicine => {
    const row = [
      `"${medicine.name}"`,
      `"${medicine.dosage}"`,
      `"${medicine.frequency}"`,
      medicine.verificationStatus,
      medicine.expiryDate || 'N/A',
    ].join(',')
    csv += row + '\n'
  })

  const blob = new Blob([csv], { type: 'text/csv' })
  const url = window.URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  window.URL.revokeObjectURL(url)
}


