'use client'

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Settings,
  UserPlus,
  Users,
  Shield,
  Loader2,
  RefreshCw,
  Edit2,
  Building,
  Key,
  Mail,
  User,
} from 'lucide-react'
import { toast } from 'sonner'

interface TeamMember {
  id: string
  name: string
  email: string
  role: 'OWNER' | 'MANAGER' | 'WORKER' | 'ACCOUNTANT'
  createdAt: string
}

interface FarmDetails {
  id: string
  name: string
  location: string | null
  users: TeamMember[]
}

interface CurrentUserInfo {
  id: string
  name: string
  email: string
  role: 'OWNER' | 'MANAGER' | 'WORKER' | 'ACCOUNTANT'
}

export default function SettingsPage() {
  const [farm, setFarm] = useState<FarmDetails | null>(null)
  const [currentUser, setCurrentUser] = useState<CurrentUserInfo | null>(null)
  const [loading, setLoading] = useState(true)

  // Edit Farm Form State
  const [farmName, setFarmName] = useState('')
  const [farmLocation, setFarmLocation] = useState('')
  const [savingFarm, setSavingFarm] = useState(false)

  // Invite Form State
  const [showInviteModal, setShowInviteModal] = useState(false)
  const [inviteName, setInviteName] = useState('')
  const [inviteEmail, setInviteEmail] = useState('')
  const [invitePassword, setInvitePassword] = useState('')
  const [inviteRole, setInviteRole] = useState<'OWNER' | 'MANAGER' | 'WORKER' | 'ACCOUNTANT'>('WORKER')
  const [submittingInvite, setSubmittingInvite] = useState(false)

  const fetchSettings = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/settings')
      const data = await res.json()
      if (res.ok) {
        setFarm(data.farm)
        setCurrentUser(data.currentUser)
        setFarmName(data.farm.name)
        setFarmLocation(data.farm.location || '')
      } else {
        toast.error(data.error || 'Failed to load settings')
      }
    } catch {
      toast.error('Connection error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchSettings()
  }, [])

  const handleUpdateFarm = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!farmName) {
      toast.error('Farm name is required')
      return
    }

    setSavingFarm(true)
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_farm',
          name: farmName,
          location: farmLocation,
        }),
      })

      const data = await res.json()
      if (res.ok) {
        toast.success('Farm details updated successfully')
        fetchSettings()
      } else {
        toast.error(data.error || 'Failed to update farm')
      }
    } catch {
      toast.error('Network error')
    } finally {
      setSavingFarm(false)
    }
  }

  const handleInviteUser = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!inviteName || !inviteEmail || !invitePassword || !inviteRole) {
      toast.error('All fields are required')
      return
    }

    setSubmittingInvite(true)
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'invite_member',
          name: inviteName,
          email: inviteEmail,
          password: invitePassword,
          role: inviteRole,
        }),
      })

      const data = await res.json()
      if (res.ok) {
        toast.success(`Successfully added ${inviteName} to the team`)
        setShowInviteModal(false)
        setInviteName('')
        setInviteEmail('')
        setInvitePassword('')
        fetchSettings()
      } else {
        toast.error(data.error || 'Failed to add user')
      }
    } catch {
      toast.error('Network error')
    } finally {
      setSubmittingInvite(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-green-500" />
      </div>
    )
  }

  const isPrivileged = currentUser?.role === 'OWNER' || currentUser?.role === 'MANAGER'

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Overview Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* User Card */}
        <div className="section-card p-5 flex flex-col items-center text-center">
          <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mb-3">
            <span className="text-green-700 font-bold text-2xl">
              {currentUser?.name.charAt(0).toUpperCase()}
            </span>
          </div>
          <h3 className="font-bold text-gray-900 text-base">{currentUser?.name}</h3>
          <p className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
            <Mail className="w-3 h-3" /> {currentUser?.email}
          </p>
          <div className="mt-4 flex items-center gap-1.5 bg-green-50 border border-green-200 text-green-700 text-xs px-3 py-1 rounded-full font-bold">
            <Shield className="w-3.5 h-3.5" />
            <span>Role: {currentUser?.role}</span>
          </div>
        </div>

        {/* Farm Config Card */}
        <div className="section-card p-5 col-span-2">
          <div className="flex items-center gap-2 mb-4 border-b border-gray-100 pb-2">
            <Building className="w-5 h-5 text-gray-500" />
            <h3 className="text-sm font-semibold text-gray-900">Farm Details</h3>
          </div>

          <form onSubmit={handleUpdateFarm} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Farm / Facility Name</label>
                <input
                  type="text"
                  value={farmName}
                  onChange={(e) => setFarmName(e.target.value)}
                  className="input-field"
                  disabled={!isPrivileged}
                  required
                />
              </div>
              <div>
                <label className="label">Facility Location</label>
                <input
                  type="text"
                  value={farmLocation}
                  onChange={(e) => setFarmLocation(e.target.value)}
                  placeholder="e.g. Sector 4, Greenfield Valley"
                  className="input-field"
                  disabled={!isPrivileged}
                />
              </div>
            </div>

            {isPrivileged ? (
              <button
                type="submit"
                disabled={savingFarm}
                className="btn-primary py-2 px-5 text-xs self-start"
              >
                {savingFarm ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save Farm Info'}
              </button>
            ) : (
              <p className="text-[11px] text-gray-400">
                💡 Only Farm Owners and Managers can edit facility parameters.
              </p>
            )}
          </form>
        </div>
      </div>

      {/* Team Directory */}
      <div className="section-card p-5">
        <div className="flex items-center justify-between mb-4 border-b border-gray-100 pb-2">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-gray-500" />
            <h3 className="text-sm font-semibold text-gray-900">Farm Crew & Team Directory</h3>
          </div>

          {isPrivileged && (
            <button
              onClick={() => setShowInviteModal(true)}
              className="text-xs text-green-700 hover:text-green-800 font-semibold bg-green-50 hover:bg-green-100/70 border border-green-200 py-1 px-3 rounded-lg flex items-center gap-1.5"
            >
              <UserPlus className="w-3.5 h-3.5" />
              Add Team Member
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100 text-gray-500 font-semibold uppercase tracking-wider">
                <th className="py-2.5 px-4">Name</th>
                <th className="py-2.5 px-4">Email</th>
                <th className="py-2.5 px-4">System Role</th>
                <th className="py-2.5 px-4">Date Added</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-gray-700">
              {farm?.users.map((member) => (
                <tr key={member.id} className="hover:bg-gray-50/50">
                  <td className="py-3 px-4 font-bold text-gray-900 flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center text-[10px] font-bold text-gray-600">
                      {member.name.charAt(0).toUpperCase()}
                    </div>
                    {member.name}
                    {member.id === currentUser?.id && (
                      <span className="text-[9px] bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded font-mono font-bold border border-blue-100">
                        You
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4">{member.email}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2 py-0.5 rounded-full font-semibold font-mono text-[9px] ${
                        member.role === 'OWNER'
                          ? 'bg-purple-100 text-purple-700'
                          : member.role === 'MANAGER'
                          ? 'bg-blue-100 text-blue-700'
                          : member.role === 'ACCOUNTANT'
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-stone-100 text-stone-700'
                      }`}
                    >
                      {member.role}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-gray-400">
                    {new Date(member.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Invite Member Modal */}
      <AnimatePresence>
        {showInviteModal && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-xl max-w-md w-full overflow-hidden border border-gray-100"
            >
              <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-stone-50">
                <h3 className="font-bold text-gray-900 flex items-center gap-2 text-base">
                  <UserPlus className="w-5 h-5 text-green-600" />
                  Add Team Member
                </h3>
                <button
                  onClick={() => setShowInviteModal(false)}
                  className="text-gray-400 hover:text-gray-600 text-xl font-medium"
                >
                  &times;
                </button>
              </div>

              <form onSubmit={handleInviteUser} className="p-6 space-y-4">
                <div>
                  <label className="label">Full Name</label>
                  <input
                    type="text"
                    value={inviteName}
                    onChange={(e) => setInviteName(e.target.value)}
                    placeholder="e.g. David Worker"
                    className="input-field"
                    required
                  />
                </div>

                <div>
                  <label className="label">Email Address</label>
                  <input
                    type="email"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="e.g. david@farm.com"
                    className="input-field"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">Role</label>
                    <select
                      value={inviteRole}
                      onChange={(e) => setInviteRole(e.target.value as any)}
                      className="input-field"
                      required
                    >
                      <option value="WORKER">Worker</option>
                      <option value="ACCOUNTANT">Accountant</option>
                      <option value="MANAGER">Manager</option>
                      <option value="OWNER">Owner</option>
                    </select>
                  </div>
                  <div>
                    <label className="label">Default Password</label>
                    <input
                      type="password"
                      value={invitePassword}
                      onChange={(e) => setInvitePassword(e.target.value)}
                      placeholder="Min. 6 chars"
                      className="input-field"
                      minLength={6}
                      required
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowInviteModal(false)}
                    className="px-4 py-2 border border-gray-200 text-gray-700 text-sm font-medium rounded-xl hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button type="submit" disabled={submittingInvite} className="btn-primary py-2 px-5">
                    {submittingInvite ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Add User'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
