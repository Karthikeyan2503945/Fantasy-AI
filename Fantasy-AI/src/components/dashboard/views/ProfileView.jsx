import React, { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  User,
  Shield,
  Key,
  CreditCard,
  ArrowRight,
  LogOut,
  CheckCircle2,
} from 'lucide-react'
import { useToast } from '../../../context/ToastContext'
import { useAuth } from '../../../context/AuthContext'

const AVATAR_GRADIENTS = [
  'from-purple-600 to-fuchsia-600',
  'from-indigo-600 to-purple-600',
  'from-pink-600 to-rose-600',
  'from-cyan-600 to-blue-600',
]

export default function ProfileView({
  user: propUser,
  onLogout,
  onOpenPricing,
  credits,
  totalCredits,
  isByokConnected = false,
}) {
  const toast = useToast()
  const { user: authUser, updateProfile, updatePassword } = useAuth()
  const user = propUser || authUser

  const [name, setName] = useState(user?.name || '')
  const [username, setUsername] = useState(user?.username || '')
  const [selectedGradient, setSelectedGradient] = useState(
    user?.avatarUrl?.startsWith('from-') ? user.avatarUrl : AVATAR_GRADIENTS[0]
  )
  const [savingProfile, setSavingProfile] = useState(false)

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [savingPassword, setSavingPassword] = useState(false)

  useEffect(() => {
    if (!user) return
    setName(user.name || user.username || '')
    setUsername(user.username || '')
    if (user.avatarUrl?.startsWith('from-')) {
      setSelectedGradient(user.avatarUrl)
    }
  }, [user])

  const liveCredits = typeof credits === 'number' ? credits : (user?.credits ?? 0)
  const allowance = typeof totalCredits === 'number' && totalCredits > 0 ? totalCredits : Math.max(liveCredits, 100)
  const hasPassword = user?.hasPassword !== false

  const initials =
    (name || username || 'U')
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || 'FA'

  const handleSaveProfile = async (e) => {
    e.preventDefault()
    if (!username.trim()) {
      toast.error('Username cannot be empty.')
      return
    }
    setSavingProfile(true)
    try {
      await updateProfile({
        name: name.trim(),
        username: username.trim().toLowerCase(),
        avatarUrl: selectedGradient,
      })
      toast.success('Profile details saved to your account.')
    } catch (err) {
      toast.error(err.message || 'Failed to update profile details.')
    } finally {
      setSavingProfile(false)
    }
  }

  const handlePasswordChange = async (e) => {
    e.preventDefault()
    if (hasPassword && !currentPassword) {
      toast.error('Please enter your current password.')
      return
    }
    if (!newPassword || newPassword.length < 8) {
      toast.error('New password must be at least 8 characters long.')
      return
    }
    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match.')
      return
    }

    setSavingPassword(true)
    try {
      const res = await updatePassword({
        ...(hasPassword ? { currentPassword } : {}),
        newPassword,
      })
      toast.success(res?.message || 'Password updated successfully.')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (err) {
      toast.error(err.message || 'Unable to update password.')
    } finally {
      setSavingPassword(false)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 12 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-6 max-w-4xl"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/[0.08]">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold text-purple-300 bg-purple-500/15 border border-purple-500/30 mb-2">
            <User className="w-3.5 h-3.5 text-[#d946ef]" />
            Account & Identity
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            User Profile & Workspace Mode
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            Manage your account profile, authentication credentials, and BYOK status.
          </p>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-rose-400 hover:text-white bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 cursor-pointer self-start sm:self-auto transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Log Out</span>
        </button>
      </div>

      {/* Profile Card & Avatar Customizer */}
      <div
        className="rounded-2xl p-6"
        style={{
          background: 'rgba(14, 9, 34, 0.72)',
          border: '1px solid rgba(168, 85, 247, 0.16)',
          backdropFilter: 'blur(20px)',
        }}
      >
        <form onSubmit={handleSaveProfile} className="space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
            <div
              className={`w-20 h-20 rounded-2xl bg-gradient-to-br ${selectedGradient} flex items-center justify-center text-2xl font-extrabold text-white shadow-xl shadow-purple-600/30 shrink-0`}
            >
              {initials}
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-white">Workspace Avatar Theme</h3>
              <div className="flex items-center gap-2">
                {AVATAR_GRADIENTS.map((grad, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setSelectedGradient(grad)}
                    className={`w-7 h-7 rounded-full bg-gradient-to-br ${grad} transition-transform cursor-pointer ${
                      selectedGradient === grad
                        ? 'scale-110 ring-2 ring-white ring-offset-2 ring-offset-black'
                        : 'opacity-70 hover:opacity-100'
                    }`}
                    aria-label={`Select avatar theme ${i + 1}`}
                  />
                ))}
              </div>
              <p className="text-[11px] text-slate-500">
                Saved directly to your user profile alongside your display name.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-white/[0.06]">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/[0.08] text-xs sm:text-sm text-white focus:outline-none focus:border-purple-400"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Username</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/[0.08] text-xs sm:text-sm text-white focus:outline-none focus:border-purple-400"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Email Address</label>
              <input
                type="email"
                value={user?.email || ''}
                readOnly
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/30 border border-white/[0.06] text-xs sm:text-sm text-slate-400 cursor-not-allowed"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={savingProfile}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-white shadow-lg shadow-purple-600/30 cursor-pointer transition-transform active:scale-95 disabled:opacity-50"
              style={{
                background: 'linear-gradient(135deg, #8b5cf6 0%, #d946ef 100%)',
              }}
            >
              {savingProfile ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>
      </div>

      {/* BYOK & Account Plan Section */}
      <div
        className="rounded-2xl p-6"
        style={{
          background: 'rgba(14, 9, 34, 0.72)',
          border: '1px solid rgba(168, 85, 247, 0.16)',
          backdropFilter: 'blur(20px)',
        }}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-purple-400" />
            Workspace Mode & Balance
          </h3>
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold text-emerald-400 bg-emerald-500/15 border border-emerald-500/30">
            BYOK Mode, using your own API keys
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 my-4">
          <div className="p-4 rounded-xl bg-purple-500/10 border border-purple-500/20">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-slate-300">Platform Credit Ledger</span>
              <span className="font-semibold text-white font-mono">
                {liveCredits} / {allowance}
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-black/40 overflow-hidden">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${Math.min(100, Math.round((liveCredits / allowance) * 100))}%`,
                  background: 'linear-gradient(90deg, #8b5cf6, #d946ef)',
                }}
              />
            </div>
            <p className="text-[11px] text-slate-400 mt-2">
              {isByokConnected
                ? 'BYOK runs incur 0 platform credits — requests route through your encrypted provider keys.'
                : 'Connect your own provider API key in Settings to run AI requests at 0 platform credit cost.'}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.08] flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white">Fantasy Pro</span>
                <span className="text-[10px] font-mono text-[#d946ef] bg-[#d946ef]/15 px-2 py-0.5 rounded-full">
                  Waitlist Open
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Team workspaces, shared encrypted vaults, and higher orchestration concurrency.
              </p>
            </div>

            <button
              type="button"
              onClick={onOpenPricing}
              className="mt-3 w-full py-2 rounded-lg text-xs font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer shadow-md shadow-purple-600/25"
              style={{
                background: 'linear-gradient(135deg, #8b5cf6 0%, #d946ef 100%)',
              }}
            >
              <span>Join Pro Waitlist</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Security & Password Section */}
      <div
        className="rounded-2xl p-6"
        style={{
          background: 'rgba(14, 9, 34, 0.72)',
          border: '1px solid rgba(168, 85, 247, 0.16)',
          backdropFilter: 'blur(20px)',
        }}
      >
        <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-4">
          <Shield className="w-4 h-4 text-purple-400" />
          Security & Authentication
        </h3>

        <div className="space-y-4">
          <div className="flex items-center justify-between p-3.5 rounded-xl bg-white/[0.02] border border-white/[0.06]">
            <div className="flex items-center gap-2.5">
              <Key className="w-4 h-4 text-emerald-400" />
              <div>
                <p className="text-xs font-medium text-white">
                  Sign-In Method: {user?.authProvider === 'google' ? 'Google OAuth' : 'Email & Password'}
                </p>
                <p className="text-[11px] text-slate-400">
                  {hasPassword
                    ? 'Password sign-in is enabled. Updating your password revokes existing refresh sessions.'
                    : 'Your account uses Google OAuth without a local password yet. Create a password below to enable email login.'}
                </p>
              </div>
            </div>
            {user?.emailVerified && (
              <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" /> Verified
              </span>
            )}
          </div>

          <div className="pt-2">
            <form onSubmit={handlePasswordChange} className="space-y-3">
              <h4 className="text-xs font-medium text-white">
                {hasPassword ? 'Change Password' : 'Create Local Password'}
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {hasPassword && (
                  <input
                    type="password"
                    placeholder="Current password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="px-3.5 py-2 rounded-xl bg-black/40 border border-white/[0.08] text-xs text-white focus:outline-none focus:border-purple-400"
                  />
                )}
                <input
                  type="password"
                  placeholder="New password (8+ chars)"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="px-3.5 py-2 rounded-xl bg-black/40 border border-white/[0.08] text-xs text-white focus:outline-none focus:border-purple-400"
                />
                <input
                  type="password"
                  placeholder="Confirm new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="px-3.5 py-2 rounded-xl bg-black/40 border border-white/[0.08] text-xs text-white focus:outline-none focus:border-purple-400"
                />
              </div>
              <button
                type="submit"
                disabled={savingPassword}
                className="px-3.5 py-1.5 rounded-lg text-xs font-medium text-purple-300 hover:text-white bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/30 cursor-pointer transition-colors disabled:opacity-50"
              >
                {savingPassword
                  ? 'Saving...'
                  : hasPassword
                  ? 'Update Password'
                  : 'Create Password'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </motion.div>
  )
}
