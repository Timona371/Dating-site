"use client"
import { useEffect, useState } from "react"
import AppLayout from "@/components/layout/AppLayout"
import { matchApi } from "@/lib/api"
import toast from "react-hot-toast"
import Link from "next/link"

interface MatchItem {
  match_id: string
  chat_id?: string | null
  user: {
    id: string
    name: string
    photo?: string | null
    last_active?: string
  }
  matched_at: string
}

function errorMessage(err: any, fallback: string) {
  const detail = err?.response?.data?.detail
  if (Array.isArray(detail)) {
    const first = detail[0]
    if (typeof first === "string") return first
    if (first?.msg) return first.msg
    return fallback
  }
  if (typeof detail === "string") return detail
  if (detail?.msg) return detail.msg
  if (err?.message?.includes("Network Error")) return "Backend unreachable"
  return fallback
}

export default function MatchesPage() {
  const [items, setItems] = useState<MatchItem[]>([])
  const [loading, setLoading] = useState(true)

  async function load() {
    setLoading(true)
    try {
      const { data } = await matchApi.getMatches(1)
      setItems(data.items || [])
    } catch (err: any) {
      toast.error(errorMessage(err, "Failed to load matches"))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  return (
    <AppLayout>
      <div className="p-8">
        <h1 className="font-display text-3xl text-[#1c1510] mb-6">Matches</h1>
        {loading && <p className="text-sm text-[#8a7060]">Loading...</p>}
        {!loading && items.length === 0 && (
          <p className="text-sm text-[#8a7060]">No matches yet.</p>
        )}
        <div className="grid md:grid-cols-2 gap-6">
          {items.map((m) => (
            <div key={m.match_id} className="bg-white border border-[#e8ddd0] rounded-2xl p-5">
              <div className="font-display text-xl text-[#1c1510] mb-1">{m.user.name}</div>
              <div className="text-xs text-[#8a7060] mb-3">Matched at {new Date(m.matched_at).toLocaleString()}</div>
              {m.chat_id ? (
                <Link
                  href={`/messages?chat=${m.chat_id}`}
                  className="inline-block text-sm text-rose-500 hover:underline"
                >
                  Open chat
                </Link>
              ) : (
                <span className="text-xs text-[#8a7060]">Chat not created yet</span>
              )}
            </div>
          ))}
        </div>
      </div>
    </AppLayout>
  )
}
