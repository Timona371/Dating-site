"use client"
import { useEffect, useState } from "react"
import AppLayout from "@/components/layout/AppLayout"
import { adminApi } from "@/lib/api"
import toast from "react-hot-toast"
import { Shield, Users, Flag, BarChart3, Ban, CheckCircle, XCircle, Search } from "lucide-react"
import clsx from "clsx"

type Report = { id: string; reporter_id: string; reported_id: string; reason: string; details: string; status: string; created_at: string }
type User = { id: string; email: string; is_verified: boolean; is_banned: boolean; is_admin: boolean; created_at: string; last_active: string }

export default function AdminPage() {
  const [tab, setTab] = useState<"stats" | "reports" | "users">("stats")
  const [stats, setStats] = useState<any>(null)
  const [reports, setReports] = useState<Report[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [reportStatus, setReportStatus] = useState("pending")
  const [search, setSearch] = useState("")
  const [loading, setLoading] = useState(true)

  useEffect(() => { loadAll() }, [])
  useEffect(() => { if (tab === "reports") loadReports() }, [reportStatus, tab])
  useEffect(() => { if (tab === "users") loadUsers() }, [search, tab])

  async function loadAll() {
    setLoading(true)
    try {
      const [s] = await Promise.all([adminApi.getStats()])
      setStats(s.data)
    } catch { toast.error("Admin access required") }
    finally { setLoading(false) }
  }

  async function loadReports() {
    try {
      const { data } = await adminApi.getReports(reportStatus)
      setReports(data.reports)
    } catch {}
  }

  async function loadUsers() {
    try {
      const { data } = await adminApi.getUsers(1, search || undefined)
      setUsers(data.users)
    } catch {}
  }

  async function reviewReport(id: string, status: string) {
    try {
      await adminApi.reviewReport(id, status)
      setReports(r => r.filter(x => x.id !== id))
      toast.success(`Report ${status}`)
    } catch { toast.error("Action failed") }
  }

  async function toggleBan(user: User) {
    try {
      if (user.is_banned) {
        await adminApi.unbanUser(user.id)
        toast.success("User unbanned")
      } else {
        await adminApi.banUser(user.id, "Admin action")
        toast.success("User banned")
      }
      loadUsers()
    } catch { toast.error("Action failed") }
  }

  const TABS = [
    { id: "stats",   label: "Overview",  icon: BarChart3 },
    { id: "reports", label: "Reports",   icon: Flag },
    { id: "users",   label: "Users",     icon: Users },
  ] as const

  return (
    <AppLayout>
      <div className="flex-1 overflow-y-auto pb-20 md:pb-6">
        <div className="max-w-4xl mx-auto px-6 py-8">

          {/* Header */}
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-xl bg-[#1c1510] flex items-center justify-center">
              <Shield size={18} className="text-rose-400" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-semibold text-[#1c1510]">Admin Panel</h1>
              <p className="text-xs text-[#8a7060]">Platform management</p>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-1 bg-[#f5ede4] rounded-xl p-1 mb-8">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button key={id} onClick={() => { setTab(id as any); if (id === "reports") loadReports(); if (id === "users") loadUsers() }}
                className={clsx(
                  "flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-all",
                  tab === id ? "bg-white text-[#1c1510] shadow-sm" : "text-[#8a7060] hover:text-[#1c1510]"
                )}>
                <Icon size={15} />{label}
              </button>
            ))}
          </div>

          {/* ── STATS ── */}
          {tab === "stats" && stats && (
            <div className="animate-fade-up">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                {[
                  { label: "Total users",     value: stats.total_users,     color: "text-[#1c1510]" },
                  { label: "Verified",         value: stats.verified_users,  color: "text-teal-600" },
                  { label: "Banned",           value: stats.banned_users,    color: "text-red-500" },
                  { label: "Pending reports",  value: stats.pending_reports, color: "text-amber-600" },
                ].map(s => (
                  <div key={s.label} className="bg-white border border-[#e8ddd0] rounded-2xl p-5">
                    <div className={clsx("font-display text-4xl font-light", s.color)}>{s.value}</div>
                    <div className="text-xs text-[#8a7060] mt-1 font-mono uppercase tracking-wide">{s.label}</div>
                  </div>
                ))}
              </div>

              {stats.pending_reports > 0 && (
                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 flex items-center gap-4">
                  <Flag className="text-amber-500 flex-shrink-0" size={22} />
                  <div>
                    <div className="font-semibold text-[#1c1510] text-sm">{stats.pending_reports} reports need review</div>
                    <button onClick={() => setTab("reports")} className="text-xs text-amber-600 hover:underline mt-0.5">
                      Go to reports →
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ── REPORTS ── */}
          {tab === "reports" && (
            <div className="animate-fade-up">
              <div className="flex gap-2 mb-5">
                {["pending","reviewed","actioned","dismissed"].map(s => (
                  <button key={s} onClick={() => setReportStatus(s)}
                    className={clsx(
                      "px-3 py-1.5 rounded-full text-xs font-medium capitalize border transition-all",
                      reportStatus === s ? "bg-[#1c1510] text-white border-[#1c1510]" : "border-[#e8ddd0] text-[#8a7060] hover:border-[#1c1510]"
                    )}>{s}</button>
                ))}
              </div>

              {reports.length === 0 ? (
                <div className="text-center py-12">
                  <Flag size={32} className="mx-auto text-[#e8ddd0] mb-3" />
                  <p className="text-sm text-[#8a7060]">No {reportStatus} reports</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {reports.map(r => (
                    <div key={r.id} className="bg-white border border-[#e8ddd0] rounded-2xl p-5">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-xs bg-red-50 text-red-600 px-2 py-0.5 rounded-full font-medium capitalize border border-red-100">
                              {r.reason.replace("_"," ")}
                            </span>
                            <span className="text-xs text-[#c4b0a0] font-mono">{new Date(r.created_at).toLocaleDateString()}</span>
                          </div>
                          <p className="text-xs text-[#8a7060]">
                            <span className="font-mono text-[#1c1510]">{r.reporter_id.slice(0,8)}…</span>
                            {" reported "}
                            <span className="font-mono text-[#1c1510]">{r.reported_id.slice(0,8)}…</span>
                          </p>
                          {r.details && <p className="text-sm text-[#4a3828] mt-2 bg-[#fdfaf6] rounded-lg p-3 border border-[#e8ddd0]">{r.details}</p>}
                        </div>
                        {r.status === "pending" && (
                          <div className="flex gap-2 flex-shrink-0">
                            <button onClick={() => reviewReport(r.id, "actioned")}
                              className="flex items-center gap-1.5 px-3 py-1.5 bg-red-500 text-white text-xs rounded-lg hover:bg-red-600 transition-colors">
                              <Ban size={12} /> Ban user
                            </button>
                            <button onClick={() => reviewReport(r.id, "dismissed")}
                              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#f5ede4] text-[#8a7060] text-xs rounded-lg hover:bg-[#e8ddd0] transition-colors">
                              <XCircle size={12} /> Dismiss
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ── USERS ── */}
          {tab === "users" && (
            <div className="animate-fade-up">
              <div className="relative mb-5">
                <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#c4b0a0]" />
                <input value={search} onChange={e => setSearch(e.target.value)} onKeyDown={e => e.key === "Enter" && loadUsers()}
                  placeholder="Search by email…"
                  className="w-full pl-9 pr-4 py-3 rounded-xl border border-[#e8ddd0] text-sm focus:outline-none focus:border-rose-400" />
              </div>

              <div className="space-y-2">
                {users.map(u => (
                  <div key={u.id} className={clsx(
                    "bg-white border rounded-xl p-4 flex items-center gap-4",
                    u.is_banned ? "border-red-100 bg-red-50" : "border-[#e8ddd0]"
                  )}>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-[#1c1510] truncate">{u.email}</span>
                        {u.is_admin && <span className="text-xs bg-[#1c1510] text-white px-2 py-0.5 rounded-full">admin</span>}
                        {u.is_banned && <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded-full border border-red-200">banned</span>}
                        {u.is_verified && <CheckCircle size={13} className="text-teal-500 flex-shrink-0" />}
                      </div>
                      <div className="text-xs text-[#c4b0a0] font-mono mt-0.5">
                        Joined {new Date(u.created_at).toLocaleDateString()} · Last active {new Date(u.last_active).toLocaleDateString()}
                      </div>
                    </div>
                    {!u.is_admin && (
                      <button onClick={() => toggleBan(u)}
                        className={clsx(
                          "text-xs px-3 py-1.5 rounded-lg border font-medium transition-all flex-shrink-0",
                          u.is_banned
                            ? "border-teal-200 text-teal-600 hover:bg-teal-50"
                            : "border-red-200 text-red-500 hover:bg-red-50"
                        )}>
                        {u.is_banned ? "Unban" : "Ban"}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  )
}
