import React from 'react'
import { Zap, ArrowUpRight } from 'lucide-react'

export default function CreditsCard({
  used = 100,
  total = 100,
  renewDate = 'Monthly Reset',
  isByokConnected = true,
}) {
  const safeTotal = total > 0 ? total : 100
  const percentage = Math.min((used / safeTotal) * 100, 100)

  return (
    <div className="p-5 rounded-2xl space-y-4 glass-card-inner">
      <div className="flex items-center justify-between">
        <h4 className="text-[11px] font-semibold text-slate-500 uppercase tracking-[0.1em] flex items-center gap-1.5">
          <Zap className="w-3.5 h-3.5 text-amber-400" />
          Workspace Balance
        </h4>
        <span className="flex items-center gap-1 text-[11px] text-purple-400 font-medium">
          BYOK Mode
          <ArrowUpRight className="w-3 h-3" />
        </span>
      </div>

      <div className="space-y-2.5">
        <div className="flex items-baseline justify-between">
          <div className="flex items-baseline gap-1">
            <span className="text-2xl font-bold text-white tabular-nums">
              {used}
            </span>
            <span className="text-[11px] text-slate-500">
              / {safeTotal.toLocaleString()}
            </span>
          </div>
          <span className="text-[10px] font-medium text-slate-500">
            {isByokConnected ? 'BYOK Active (0 fee)' : 'Platform balance'}
          </span>
        </div>

        {/* Progress bar */}
        <div className="w-full h-1 rounded-full overflow-hidden" style={{ background: 'rgba(139, 92, 246, 0.08)' }}>
          <div
            className="h-full rounded-full transition-all duration-1000 ease-out"
            style={{
              width: `${percentage}%`,
              background: 'linear-gradient(90deg, #8b5cf6, #d946ef)',
            }}
          />
        </div>
      </div>

      <p className="text-[10px] text-slate-500 leading-relaxed">
        BYOK Mode, using your own API keys •{' '}
        <span className="text-slate-400">{renewDate}</span>
      </p>
    </div>
  )
}
