import { useEffect, useState } from "react"
import {
  History, ScanLine, ClipboardList, CalendarDays, Heart, Settings,
  ListTree, Volume2, FileText, Menu, X, LayoutDashboard, ChevronLeft, ChevronRight
} from "lucide-react"
import { NavLink, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom"
import { ErrorBoundary } from "./components/ErrorBoundary"
import { LoginPage } from "./components/auth/LoginPage"
import { SignupPage } from "./components/auth/SignupPage"
import { SplashScreen } from "./components/auth/SplashScreen"
import { DashboardPage } from "./components/DashboardPage"
import { LabRecordsPage } from "./components/mediscan/LabRecordsPage"
import { ProtectedRoute } from "./components/ProtectedRoute"
import { SettingsPage } from "./components/SettingsPage"
import { MyAllergiesPage } from "./components/mediscan/MyAllergiesPage"
import { HistoryComponent } from "./components/mediscan/HistoryComponent"
import { ResultsComponent } from "./components/mediscan/ResultsComponent"
import { ScheduleComponent } from "./components/mediscan/ScheduleComponent"
import { TranscribedScreen } from "./components/mediscan/TranscribedScreen"
import { UploadComponent } from "./components/mediscan/UploadComponent"
import { TimelineView } from "./components/mediscan/TimelineView"
import { ToastContainer } from "./components/ToastContainer"
import { showNotification } from "./lib/notificationService"
import { loadVoices } from "./lib/voiceReminder"
import { Alert } from "./components/ui/alert"
import { Button } from "./components/ui/button"
import { MediScanProvider, useMediScanContext } from "./context/MediScanContext"
import { useVoiceReminder } from "./hooks/useVoiceReminder"
import { useAuth } from "./hooks/useAuth"
import { useTranslation } from "./hooks/useTranslation"

const getGreeting = () => {
  const hour = new Date().getHours()
  if (hour < 12) return "👋 Good Morning"
  if (hour < 18) return "👋 Good Afternoon"
  return "👋 Good Evening"
}

// ── Navigation items ──
const navItems = [
  { to: "/upload", icon: <ScanLine className="h-5 w-5" />, labelKey: "nav.upload" as const, label: "Upload" },
  { to: "/results", icon: <ClipboardList className="h-5 w-5" />, labelKey: "nav.results" as const, label: "Results" },
  { to: "/schedule", icon: <CalendarDays className="h-5 w-5" />, labelKey: "nav.schedule" as const, label: "Schedule" },
  { to: "/history", icon: <History className="h-5 w-5" />, labelKey: "nav.history" as const, label: "History" },
  { to: "/timeline", icon: <ListTree className="h-5 w-5" />, labelKey: "nav.timeline" as const, label: "Timeline" },
  { to: "/allergies", icon: <Heart className="h-5 w-5" />, labelKey: "nav.allergies" as const, label: "Allergies" },
  { to: "/labs", icon: <FileText className="h-5 w-5" />, label: "Lab Records" },
  { to: "/dashboard", icon: <LayoutDashboard className="h-5 w-5" />, label: "Dashboard" },
  { to: "/settings", icon: <Settings className="h-5 w-5" />, label: "Settings" },
]

// ── Desktop Sidebar ──
function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const { logout } = useAuth()
  const { t } = useTranslation()
  const navigate = useNavigate()

  return (
    <aside
      className={`hidden md:flex flex-col fixed top-0 left-0 h-screen z-30 bg-white/80 backdrop-blur-xl border-r border-gray-200/60 transition-all duration-300 ${
        collapsed ? "w-[72px]" : "w-[240px]"
      }`}
    >
      {/* Brand */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-gray-200/60">
        <div className="h-10 w-10 min-w-[40px] rounded-2xl bg-white shadow-sm flex items-center justify-center p-1.5 hover:shadow-md transition-shadow">
          <img src="/app-logo.png" alt="Logo" className="h-full w-full object-contain" />
        </div>
        {!collapsed && (
          <div className="overflow-hidden">
            <h1 className="text-base font-bold text-slate-900 truncate">{t("app.title")}</h1>
            <p className="text-[11px] text-slate-500 truncate">{t("app.subtitle")}</p>
          </div>
        )}
      </div>

      {/* Nav Items */}
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-1 sidebar-scrollbar">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group ${
                isActive
                  ? "bg-gradient-to-r from-blue-500/10 to-indigo-500/10 text-blue-700 shadow-sm"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              } ${collapsed ? "justify-center" : ""}`
            }
            title={item.label}
          >
            <span className="min-w-[20px] flex items-center justify-center">{item.icon}</span>
            {!collapsed && <span className="truncate">{item.label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* Bottom Actions */}
      <div className="border-t border-gray-200/60 p-3 space-y-2">
        <button
          onClick={async () => { await logout(); navigate("/login") }}
          className={`flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-medium text-red-600 hover:bg-red-50 transition-all duration-200 ${collapsed ? "justify-center" : ""}`}
        >
          <X className="h-5 w-5 min-w-[20px]" />
          {!collapsed && <span>Sign Out</span>}
        </button>
        <button
          onClick={onToggle}
          className={`flex items-center gap-3 w-full px-3 py-2 rounded-xl text-xs font-medium text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-all duration-200 ${collapsed ? "justify-center" : ""}`}
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <><ChevronLeft className="h-4 w-4" /><span>Collapse</span></>}
        </button>
      </div>
    </aside>
  )
}

// ── Mobile Bottom Nav ──
function MobileBottomNav() {
  const mobileItems = navItems.slice(0, 5)
  const moreItems = navItems.slice(5)
  const [showMore, setShowMore] = useState(false)
  const location = useLocation()

  // Close "more" menu when route changes
  useEffect(() => { setShowMore(false) }, [location.pathname])

  const isMoreActive = moreItems.some((item) => location.pathname.startsWith(item.to))

  return (
    <>
      {/* "More" pop-up menu */}
      {showMore && (
        <div className="md:hidden fixed bottom-16 left-0 right-0 z-50 px-3 pb-2 animate-slide-up">
          <div className="bg-white/95 backdrop-blur-xl border border-gray-200 rounded-2xl shadow-2xl p-2 grid grid-cols-4 gap-1">
            {moreItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setShowMore(false)}
                className={({ isActive }) =>
                  `flex flex-col items-center gap-1 py-2.5 px-1 rounded-xl text-xs font-medium transition-all ${
                    isActive ? "text-blue-600 bg-blue-50" : "text-slate-600 hover:text-blue-500 hover:bg-slate-50"
                  }`
                }
              >
                {item.icon}
                <span className="text-[10px] leading-tight text-center">{item.label}</span>
              </NavLink>
            ))}
          </div>
        </div>
      )}

      {/* Bottom tabs */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/80 backdrop-blur-xl border-t border-gray-200/60 safe-area-bottom">
        <div className="grid grid-cols-6 max-w-lg mx-auto">
          {mobileItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 py-2.5 px-1 font-medium transition-all duration-200 ${
                  isActive ? "text-blue-600" : "text-slate-500 hover:text-blue-500"
                }`
              }
            >
              {item.icon}
              <span className="text-[10px] leading-tight">{item.label}</span>
            </NavLink>
          ))}
          <button
            onClick={() => setShowMore(!showMore)}
            className={`flex flex-col items-center justify-center gap-0.5 py-2.5 px-1 font-medium transition-all duration-200 ${
              isMoreActive || showMore ? "text-blue-600" : "text-slate-500 hover:text-blue-500"
            }`}
          >
            <Menu className="h-5 w-5" />
            <span className="text-[10px] leading-tight">More</span>
          </button>
        </div>
      </nav>
    </>
  )
}

// ── Mobile Header ──
function MobileHeader({ onVoiceHelp, isSpeaking, isVoiceSupported }: {
  onVoiceHelp: () => void; isSpeaking: boolean; isVoiceSupported: boolean
}) {
  const { t } = useTranslation()
  return (
    <header className="md:hidden sticky top-0 z-20 bg-white/80 backdrop-blur-xl border-b border-gray-200/60">
      <div className="flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-white shadow-sm flex items-center justify-center p-1.5">
            <img src="/app-logo.png" alt="Logo" className="h-full w-full object-contain" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-slate-900">{t("app.title")}</h1>
            <p className="text-[10px] text-slate-500">{t("app.subtitle")}</p>
          </div>
        </div>
        <button
          onClick={onVoiceHelp}
          disabled={!isVoiceSupported || isSpeaking}
          className={`rounded-xl px-3 py-2 text-xs font-semibold transition-all ${
            !isVoiceSupported
              ? "bg-slate-200 text-slate-400 cursor-not-allowed"
              : isSpeaking
              ? "bg-blue-300 text-white"
              : "bg-blue-500 text-white hover:bg-blue-600 shadow-md shadow-blue-500/20"
          }`}
        >
          <Volume2 className="h-4 w-4 inline-block mr-1" />
          {isSpeaking ? t("help.speaking") : t("help.help")}
        </button>
      </div>
      {/* Greeting banner */}
      <div className="px-4 pb-3">
        <div className="bg-gradient-to-r from-blue-500/8 to-indigo-500/8 rounded-xl px-3 py-2">
          <p className="text-sm font-semibold text-slate-900">{getGreeting()}</p>
          <p className="text-xs text-slate-600">{t("app.stayOnTrack")}</p>
        </div>
      </div>
    </header>
  )
}

// ── Desktop Header ──
function DesktopHeader({ onVoiceHelp, isSpeaking, isVoiceSupported }: {
  onVoiceHelp: () => void; isSpeaking: boolean; isVoiceSupported: boolean;
}) {
  const { t } = useTranslation()
  return (
    <header className={`hidden md:block sticky top-0 z-20 bg-white/70 backdrop-blur-xl border-b border-gray-200/60 transition-all duration-300`}>
      <div className="flex items-center justify-between px-8 py-4 max-w-7xl mx-auto">
        <div>
          <p className="text-xl font-bold text-slate-900">{getGreeting()}</p>
          <p className="text-sm text-slate-500 mt-0.5">{t("app.stayOnTrack")}</p>
        </div>
        <button
          onClick={onVoiceHelp}
          disabled={!isVoiceSupported || isSpeaking}
          className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-200 ${
            !isVoiceSupported
              ? "bg-slate-200 text-slate-400 cursor-not-allowed"
              : isSpeaking
              ? "bg-blue-300 text-white"
              : "bg-gradient-to-r from-blue-500 to-indigo-600 text-white hover:shadow-lg hover:shadow-blue-500/25 hover:scale-105"
          }`}
        >
          <Volume2 className="h-4 w-4 inline-block mr-1.5" />
          {isSpeaking ? t("help.speaking") : t("help.help")}
        </button>
      </div>
    </header>
  )
}

function AppLayout() {
  const { t } = useTranslation()
  const {
    isLoading, progress, error, currentPrescription, history, userAllergies,
    allergyProfiles, groupedSchedule, conflicts, alerts, scanPrescription,
    setAllergies, setMedicineExpiry, clearError, setErrorMessage, addManualMedicine,
    markDoseTaken, markDoseSkipped, dismissAlertHandler, refreshAlerts,
    addAllergyProfile, editAllergyProfile, removeAllergyProfile, ingestLabReport,
  } = useMediScanContext()

  const location = useLocation()
  const navigate = useNavigate()
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [helpLanguage, setHelpLanguage] = useState<"en" | "hi" | "ta">("en")
  const [ttsLocale, setTtsLocale] = useState<"en-US" | "hi-IN" | "ta-IN">("en-US")
  const [voiceEnabled, setVoiceEnabled] = useState(true)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const { isSupported, playReminder, requestVoicePermission } = useVoiceReminder({ autoPlaySound: false, enableSpeech: true })

  const moduleHelpTexts: Record<"en" | "hi" | "ta", Record<string, string>> = {
    en: {
      upload: "Upload page: use this module to upload your prescription or lab image. After upload, the app will extract medicine names, dosages, and schedule details for you.",
      results: "Results page: review extracted medicines and dosing instructions. You can correct or add allergies and expiry details before saving.",
      schedule: "Schedule page: view your daily dosage plan, track doses as taken or skipped, and manage reminders. The dashboard updates in real-time with adherence metrics.",
      history: "History page: see your past prescriptions, dose tracking history, and analytics for adherence over time.",
      timeline: "Timeline page: review your medication events, scan entries, and progress timeline in chronological order.",
      allergies: "Allergies page: add, edit, or remove your allergy profiles, and get cross-check alerts for dangerous drug interactions.",
      settings: "Settings page: configure voice reminders, sounds, and app preferences to match your daily routine.",
      default: "Welcome to MediScan AI. Navigate between Upload, Results, Schedule, History, Timeline, Allergies and Settings to manage your medication schedule.",
    },
    hi: {
      upload: "अपलोड पेज: इस मॉड्यूल का उपयोग अपनी प्रिस्क्रिप्शन या लैब इमेज अपलोड करने के लिए करें।",
      results: "रिज़ल्ट पेज: निकाली गई दवाओं और डोज़ निर्देशों की समीक्षा करें।",
      schedule: "शेड्यूल पेज: अपना दैनिक डोज़ प्लान देखें।",
      history: "हिस्ट्री पेज: अपने पिछले प्रिस्क्रिप्शन देखें।",
      timeline: "टाइमलाइन पेज: अपने दवा इवेंट देखें।",
      allergies: "एलर्जी पेज: अपनी एलर्जी प्रोफाइल जोड़ें।",
      settings: "सेटिंग्स पेज: अपनी वॉइस रिमाइंडर समायोजित करें।",
      default: "MediScan AI में स्वागत है।",
    },
    ta: {
      upload: "பதிவேற்றம் பக்கம்: உங்கள் மருந்து படத்தை பதிவேற்றவும்.",
      results: "முடிவுகள் பக்கம்: கண்டறியப்பட்ட மருந்துகளை சரிபார்க்கவும்.",
      schedule: "அட்டவணை பக்கம்: தினசரி மருந்து திட்டத்தை பார்க்கவும்.",
      history: "வரலாறு பக்கம்: கடந்த மருந்து பதிவை காண்க.",
      timeline: "அடைவை பக்கம்: மருந்து நிகழ்வுகளை காண்க.",
      allergies: "ஆலர்ஜீ பக்கம்: ஆலர்ஜீ விவரங்களை சேர்க்கவும்.",
      settings: "அமைப்புகள் பக்கம்: குரல் நினைவூட்டிகளை அமைக்கவும்.",
      default: "MediScan AI-க்கு வரவேற்கின்றோம்.",
    },
  }

  const getModuleHelpText = (pathname: string, lang: "en" | "hi" | "ta") => {
    const lookup = moduleHelpTexts[lang] || moduleHelpTexts.en
    if (pathname.startsWith("/upload")) return lookup.upload
    if (pathname.startsWith("/results")) return lookup.results
    if (pathname.startsWith("/schedule")) return lookup.schedule
    if (pathname.startsWith("/history")) return lookup.history
    if (pathname.startsWith("/timeline")) return lookup.timeline
    if (pathname.startsWith("/allergies")) return lookup.allergies
    if (pathname.startsWith("/settings")) return lookup.settings
    return lookup.default
  }

  useEffect(() => {
    try {
      const saved = localStorage.getItem("mediScanHelpLanguage")
      if (saved === "en" || saved === "hi" || saved === "ta") setHelpLanguage(saved)
      const savedTts = localStorage.getItem("mediScanTtsLocale")
      if (savedTts === "en-US" || savedTts === "hi-IN" || savedTts === "ta-IN") setTtsLocale(savedTts)
      const savedVoiceEnabled = localStorage.getItem("mediScanVoiceEnabled")
      if (savedVoiceEnabled !== null) setVoiceEnabled(savedVoiceEnabled !== "false")
      const savedCollapsed = localStorage.getItem("mediScanSidebarCollapsed")
      if (savedCollapsed !== null) setSidebarCollapsed(savedCollapsed === "true")
    } catch { /* ignore */ }
    loadVoices().catch((error: unknown) => console.warn("Failed to preload voices:", error))
  }, [])

  useEffect(() => { localStorage.setItem("mediScanHelpLanguage", helpLanguage) }, [helpLanguage])
  useEffect(() => { localStorage.setItem("mediScanTtsLocale", ttsLocale) }, [ttsLocale])
  useEffect(() => { localStorage.setItem("mediScanSidebarCollapsed", String(sidebarCollapsed)) }, [sidebarCollapsed])

  const handleVoiceHelp = async () => {
    if (!voiceEnabled) {
      showNotification("info", "Voice Help Disabled", "Voice help is currently disabled. Enable it in Settings.", { duration: 3000 })
      return
    }
    if (!isSupported || isSpeaking) return
    const canSpeak = await requestVoicePermission()
    if (!canSpeak) return
    const message = getModuleHelpText(location.pathname, helpLanguage)
    const getTtsLocaleForHelp = (helpLang: "en" | "hi" | "ta"): "en-US" | "hi-IN" | "ta-IN" => {
      switch (helpLang) { case "hi": return "hi-IN"; case "ta": return "ta-IN"; default: return "en-US" }
    }
    const appropriateTtsLocale = getTtsLocaleForHelp(helpLanguage)
    setIsSpeaking(true)
    try {
      await playReminder(message, true, appropriateTtsLocale)
    } catch (error) {
      console.error("Voice help failed:", error)
      if (appropriateTtsLocale !== "en-US") {
        try { await playReminder(message, true, "en-US") } catch { /* fallback failed */ }
      }
    } finally {
      setIsSpeaking(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50/30">
      {/* Desktop Sidebar */}
      <Sidebar collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} />

      {/* Main content area — shifts right on desktop when sidebar is visible */}
      <div className={`transition-all duration-300 ${sidebarCollapsed ? "main-content-collapsed" : "main-content-expanded"}`}>
        {/* Mobile header */}
        <MobileHeader onVoiceHelp={handleVoiceHelp} isSpeaking={isSpeaking} isVoiceSupported={isSupported} />
        {/* Desktop header */}
        <DesktopHeader onVoiceHelp={handleVoiceHelp} isSpeaking={isSpeaking} isVoiceSupported={isSupported} />

        {/* Page content */}
        <section className="p-4 md:px-8 md:py-6 pb-24 md:pb-8 max-w-7xl mx-auto">
          {error ? (
            <Alert className="flex items-center justify-between gap-3 border-red-200 bg-red-50 text-red-800 hover:bg-red-100 transition-colors mb-4">
              <div className="flex-1">
                <p className="text-sm font-medium">{error}</p>
              </div>
              <Button className="bg-red-600 hover:bg-red-700 px-3 py-1 text-xs" onClick={clearError}>
                {t("common.dismiss")}
              </Button>
            </Alert>
          ) : null}

          <Routes>
            <Route path="/upload" element={
              <UploadComponent isLoading={isLoading} progress={progress} onClientError={setErrorMessage}
                onIngestLab={async (file) => { await ingestLabReport(file); navigate("/timeline") }}
                onScan={async (file, shouldUploadImage) => { 
                  await scanPrescription(file, shouldUploadImage); 
                  // Small delay to ensure state update
                  setTimeout(() => navigate("/results"), 100);
                }}
              />
            } />
            <Route path="/results" element={
              <div>
                <div className="p-2 bg-blue-100 border border-blue-300 rounded text-xs mb-4">
                  <strong>App Debug:</strong> Current Prescription ID: {currentPrescription?.id || 'none'}, 
                  Medicines: {currentPrescription?.medicines?.length || 0}, 
                  Names: {currentPrescription?.medicines?.map(m => m.name).join(', ') || 'none'}
                </div>
                <ResultsComponent 
                  prescription={currentPrescription} 
                  allergies={userAllergies} 
                  onSetAllergies={setAllergies} 
                  onSetExpiry={setMedicineExpiry} 
                />
              </div>
            } />
            <Route path="/schedule" element={
              <ScheduleComponent groups={groupedSchedule} medicines={currentPrescription?.medicines ?? []} alerts={alerts}
                onAddMedicine={addManualMedicine} onMarkTaken={markDoseTaken} onMarkSkipped={markDoseSkipped}
                onDismissAlert={dismissAlertHandler} onSetExpiry={setMedicineExpiry} drugConflicts={conflicts} refreshAlerts={refreshAlerts}
              />
            } />
            <Route path="/history" element={<HistoryComponent history={history} />} />
            <Route path="/timeline" element={<TimelineView />} />
            <Route path="/transcribed" element={<TranscribedScreen />} />
            <Route path="/allergies" element={
              <MyAllergiesPage allergies={allergyProfiles} medicines={currentPrescription?.medicines ?? []}
                onAdd={addAllergyProfile} onEdit={editAllergyProfile} onDelete={removeAllergyProfile}
              />
            } />
            <Route path="/settings" element={
              <SettingsPage helpLanguage={helpLanguage} onHelpLanguageChange={setHelpLanguage} ttsLocale={ttsLocale} onTtsLocaleChange={setTtsLocale} />
            } />
            <Route path="*" element={<Navigate to="/upload" replace />} />
          </Routes>
        </section>
      </div>

      {/* Mobile bottom nav */}
      <MobileBottomNav />
    </div>
  )
}

function App() {
  const { user, isLoading } = useAuth()
  const { t } = useTranslation()
  const [showSplash, setShowSplash] = useState(true)

  useEffect(() => {
    // Show splash for 2.5 seconds
    const timer = setTimeout(() => {
      setShowSplash(false)
    }, 2500)
    return () => clearTimeout(timer)
  }, [])

  if (showSplash) {
    return <SplashScreen />
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-blue-50">
        <div className="text-center">
          <div className="inline-flex h-12 w-12 rounded-full border-4 border-blue-200 border-t-blue-500 animate-spin mb-4" />
          <p className="text-sm text-slate-600">{t("auth.checkingAuth")}</p>
        </div>
      </div>
    )
  }

  return (
    <ErrorBoundary>
      <ToastContainer />
      <Routes>
        {!user ? (
          <>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </>
        ) : (
          <>
            <Route path="/dashboard" element={
              <MediScanProvider userId={user.id}><DashboardPage /></MediScanProvider>
            } />
            <Route path="/labs" element={
              <MediScanProvider userId={user.id}><LabRecordsPage /></MediScanProvider>
            } />
            <Route path="/*" element={
              <ProtectedRoute>
                <MediScanProvider userId={user.id}><AppLayout /></MediScanProvider>
              </ProtectedRoute>
            } />
          </>
        )}
      </Routes>
    </ErrorBoundary>
  )
}

export default App
