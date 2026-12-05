import React, { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  TrendingUp,
  Zap,
  Sparkles,
  CheckCircle2,
  FolderOpen,
  MessageSquare,
} from 'lucide-react'
import { fetchAnalyticsSummary } from '../../../services/apiClient'

export default function AnalyticsView({ credits = 0, totalCredits = 100, isAuthenticated = false }) {
  const [summary, setSummary] = useState(null)
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    if (!isAuthenticated) {
      setSummary(null)
      return
    }
    let mounted = true
    setIsLoading(true)
    fetchAnalyticsSummary({ skipAuthInterceptor: true, silentError: true })
      .then((res) => {
        if (mounted && res?.success && res.summary) {
          setSummary(res.summary)
        }
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setIsLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [isAuthenticated])

  const totals = summary?.totals || {
    totalGenerations: 0,
    completedCount: 0,
    failedCount: 0,
    successRate: 100,
    projectsCount: 0,
    threadsCount: 0,
  }
  const dailyActivity = summary?.dailyActivity || []
  const maxDayCount = Math.max(...dailyActivity.map((d) => d.count), 1)
  const byTypeEntries = Object.entries(summary?.byType || {}).sort((a, b) => b[1] - a[1])
  const byProvider = summary?.byProvider || []
  const transactions = summary?.recentTransactions || []

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 12 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/[0.08]">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold text-purple-300 bg-purple-500/15 border border-purple-500/30 mb-2">
            <TrendingUp className="w-3.5 h-3.5 text-[#d946ef]" />
            Workspace Telemetry & Ledger
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            Analytics & Usage Summary
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            Real database breakdown of your generations, active BYOK providers, and credit ledger.
          </p>
        </div>
      </div>

      {/* 4 Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          className="rounded-2xl p-5"
          style={{
            background: 'rgba(14, 9, 34, 0.72)',
            border: '1px solid rgba(168, 85, 247, 0.16)',
          }}
        >
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Total Generations</span>
            <Sparkles className="w-4 h-4 text-[#d946ef]" />
          </div>
          <div className="text-2xl font-bold text-white tracking-tight">
            {isLoading ? '...' : totals.totalGenerations}
          </div>
          <div className="mt-3 text-[11px] text-slate-400">
            {totals.completedCount} completed • {totals.failedCount} failed
          </div>
        </div>

        <div
          className="rounded-2xl p-5"
          style={{
            background: 'rgba(14, 9, 34, 0.72)',
            border: '1px solid rgba(168, 85, 247, 0.16)',
          }}
        >
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Success Rate</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-white tracking-tight">
            {isLoading ? '...' : `${totals.successRate}%`}
          </div>
          <div className="mt-3 text-[11px] text-slate-400">BYOK Mode, using your own API keys</div>
        </div>

        <div
          className="rounded-2xl p-5"
          style={{
            background: 'rgba(14, 9, 34, 0.72)',
            border: '1px solid rgba(168, 85, 247, 0.16)',
          }}
        >
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Saved Projects & Threads</span>
            <FolderOpen className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-2xl font-bold text-white tracking-tight">
            {totals.projectsCount} / {totals.threadsCount}
          </div>
          <div className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-400">
            <MessageSquare className="w-3 h-3" /> Projects / Chat threads
          </div>
        </div>

        <div
          className="rounded-2xl p-5"
          style={{
            background: 'rgba(14, 9, 34, 0.72)',
            border: '1px solid rgba(168, 85, 247, 0.16)',
          }}
        >
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Platform Wallet</span>
            <Zap className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-white tracking-tight">
            {credits} <span className="text-xs font-normal text-slate-500">/ {totalCredits}</span>
          </div>
          <div className="mt-3 text-[11px] text-slate-400">BYOK calls consume 0 credits</div>
        </div>
      </div>

      {/* 7-Day Activity & Provider Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div
          className="lg:col-span-8 rounded-2xl p-5 sm:p-6"
          style={{
            background: 'rgba(14, 9, 34, 0.72)',
            border: '1px solid rgba(168, 85, 247, 0.16)',
          }}
        >
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-sm font-semibold text-white">Daily Generation Activity</h3>
              <p className="text-xs text-slate-400 mt-0.5">Last 7 UTC days from database records</p>
            </div>
          </div>

          {dailyActivity.length === 0 ? (
            <div className="h-40 flex items-center justify-center text-xs text-slate-500">
              Sign in and run generations to populate your 7-day chart.
            </div>
          ) : (
            <div className="h-48 flex items-end justify-between gap-2 sm:gap-4 pt-6 px-2">
              {dailyActivity.map((item) => {
                const heightPct = item.count === 0 ? 4 : Math.max(12, Math.round((item.count / maxDayCount) * 100))
                return (
                  <div key={item.date} className="flex-1 flex flex-col items-center gap-2 group">
                    <span className="text-[10px] font-mono text-slate-400">
                      {item.count}
                    </span>
                    <div className="w-full max-w-[40px] bg-black/40 rounded-t-xl h-36 flex items-end p-1">
                      <div
                        className="w-full rounded-t-lg transition-all duration-500"
                        style={{
                          height: `${heightPct}%`,
                          background:
                            item.count > 0
                              ? 'linear-gradient(180deg, #d946ef, #8b5cf6)'
                              : 'rgba(148, 163, 184, 0.18)',
                        }}
                      />
                    </div>
                    <span className="text-[10px] text-slate-400 font-medium">{item.label}</span>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Breakdown by type & provider */}
        <div
          className="lg:col-span-4 rounded-2xl p-5 sm:p-6 space-y-5"
          style={{
            background: 'rgba(14, 9, 34, 0.72)',
            border: '1px solid rgba(168, 85, 247, 0.16)',
          }}
        >
          <div>
            <h3 className="text-sm font-semibold text-white mb-3">Usage by Provider & Type</h3>
            {byProvider.length === 0 && byTypeEntries.length === 0 ? (
              <p className="text-xs text-slate-500">No generation activity recorded yet.</p>
            ) : (
              <div className="space-y-3">
                {byProvider.map((p) => (
                  <div key={p.provider} className="flex items-center justify-between text-xs">
                    <span className="uppercase font-mono text-purple-300">{p.provider}</span>
                    <span className="text-white font-semibold">{p.count} runs</span>
                  </div>
                ))}
                {byTypeEntries.length > 0 && (
                  <div className="pt-3 border-t border-white/[0.06] space-y-2">
                    {byTypeEntries.map(([type, count]) => (
                      <div key={type} className="flex items-center justify-between text-xs text-slate-300">
                        <span className="capitalize">{type}</span>
                        <span className="font-mono text-slate-200">{count}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Real Credit Transactions */}
      <div
        className="rounded-2xl p-5 sm:p-6"
        style={{
          background: 'rgba(14, 9, 34, 0.72)',
          border: '1px solid rgba(168, 85, 247, 0.16)',
        }}
      >
        <h3 className="text-sm font-semibold text-white mb-4">Recent Credit Ledger Entries</h3>
        {transactions.length === 0 ? (
          <p className="text-xs text-slate-500">
            No credit transactions recorded. Connected BYOK runs incur 0 platform credits.
          </p>
        ) : (
          <div className="divide-y divide-white/[0.06]">
            {transactions.map((tx) => (
              <div key={tx.id} className="py-3 flex items-center justify-between text-xs gap-4">
                <div>
                  <p className="text-white font-medium">{tx.description || tx.action_type}</p>
                  <p className="text-[11px] text-slate-500">
                    {new Date(tx.created_at).toLocaleString()}
                  </p>
                </div>
                <div className="text-right font-mono">
                  <span
                    className={
                      tx.direction === 'credit' ? 'text-emerald-400' : 'text-rose-400'
                    }
                  >
                    {tx.direction === 'credit' ? `+${tx.amount}` : `-${tx.amount}`}
                  </span>
                  <p className="text-[10px] text-slate-500">Bal: {tx.balance_after}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  )
}
