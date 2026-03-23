import { useEffect, useState } from "react"

export function SplashScreen() {
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    // Small delay to trigger Fade In
    const timer = setTimeout(() => setIsVisible(true), 100)
    return () => clearTimeout(timer)
  }, [])

  return (
    <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-gradient-to-br from-[#f0f9ff] via-white to-[#e0f2fe]">
      <div 
        className={`transition-all duration-1000 transform flex flex-col items-center ${
          isVisible ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-95 translate-y-4'
        }`}
      >
        <img 
          src="/splash-logo.png" 
          alt="MediScan AI" 
          className="max-w-[280px] md:max-w-[420px] drop-shadow-2xl"
        />
        
        {/* Loading indicator */}
        <div className="mt-12 flex flex-col items-center gap-3">
          <div className="flex gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full bg-blue-500/80 animate-bounce [animation-delay:-0.3s]"></div>
            <div className="w-2.5 h-2.5 rounded-full bg-blue-500/80 animate-bounce [animation-delay:-0.15s]"></div>
            <div className="w-2.5 h-2.5 rounded-full bg-blue-500/80 animate-bounce"></div>
          </div>
          <p className="text-slate-400 text-[10px] font-medium tracking-widest uppercase mt-2">
            Loading Intelligence
          </p>
        </div>
      </div>
      
      {/* Bottom version or branding */}
      <div className="absolute bottom-8 text-slate-300 text-[10px] font-medium tracking-tighter">
        SECURE HEALTH DATA • v2.4.0
      </div>
    </div>
  )
}
