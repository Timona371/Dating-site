"use client"
import { useEffect, useState } from "react"
import AppLayout from "@/components/layout/AppLayout"
import { matchApi } from "@/lib/api"
import toast from "react-hot-toast"

interface DiscoveryItem {
  user_id: string
  name: string
  age: number
  gender: string
  bio?: string
  photos?: string[]
  interests?: string[]
  location_name?: string
  distance_km?: number
  looking_for?: string
  last_active?: string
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

export default function DiscoverPage() {
  const [items, setItems] = useState<DiscoveryItem[]>([])
  const [page, setPage] = useState(1)
  const [hasNext, setHasNext] = useState(false)
  const [loading, setLoading] = useState(true)

  async function load(p = 1) {
    setLoading(true)
    try {
      const { data } = await matchApi.getDiscovery(p)
      setItems(data.items || [])
      setHasNext(Boolean(data.has_next))
      setPage(p)
    } catch (err: any) {
      toast.error(errorMessage(err, "Failed to load discovery"))
    } finally {
      setLoading(false)
    }
  }

  async function like(userId: string, isSuper = false) {
    try {
      const { data } = await matchApi.like(userId, isSuper)
      setItems((prev) => prev.filter((i) => i.user_id !== userId))
      if (data.is_match) toast.success("It's a match!")
      else toast.success("Liked")
    } catch (err: any) {
      toast.error(errorMessage(err, "Like failed"))
    }
  }

  useEffect(() => {
    load(1)
  }, [])

  return (
    <AppLayout>
      <div className="p-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="font-display text-3xl text-[#1c1510]">Discover</h1>
          <button
            onClick={() => load(1)}
            className="text-xs text-[#8a7060] border border-[#e8ddd0] px-3 py-2 rounded-full hover:border-rose-300"
          >
            Refresh
          </button>
        </div>

        {loading && <p className="text-sm text-[#8a7060]">Loading...</p>}

        {!loading && items.length === 0 && (
          <p className="text-sm text-[#8a7060]">No profiles right now. Try again later.</p>
        )}

        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6">
          {items.map((p) => (
            <div key={p.user_id} className="bg-white border border-[#e8ddd0] rounded-2xl p-5">
              <div className="flex items-center justify-between mb-2">
                <div className="font-display text-xl text-[#1c1510]">{p.name}, {p.age}</div>
                <div className="text-xs text-[#8a7060]">{p.distance_km ? `${p.distance_km} km` : ""}</div>
              </div>
              <div className="text-xs text-[#8a7060] mb-3">{p.gender} · {p.location_name || "Unknown"}</div>
              {p.bio && <p className="text-sm text-[#4a3828] mb-3">{p.bio}</p>}
              <div className="flex flex-wrap gap-2 mb-4">
                {(p.interests || []).slice(0, 5).map((t) => (
                  <span key={t} className="text-xs bg-rose-50 text-rose-500 px-2 py-1 rounded-full border border-rose-100">{t}</span>
                ))}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => like(p.user_id, false)}
                  className="flex-1 py-2 rounded-full bg-[#c94f6a] text-white text-sm font-semibold"
                >
                  Like
                </button>
                <button
                  onClick={() => like(p.user_id, true)}
                  className="flex-1 py-2 rounded-full border border-[#e8ddd0] text-sm"
                >
                  Super
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 flex items-center gap-3">
          <button
            disabled={page <= 1}
            onClick={() => load(page - 1)}
            className="text-xs px-3 py-2 rounded-full border border-[#e8ddd0] disabled:opacity-50"
          >
            Previous
          </button>
          <button
            disabled={!hasNext}
            onClick={() => load(page + 1)}
            className="text-xs px-3 py-2 rounded-full border border-[#e8ddd0] disabled:opacity-50"
          >
            Next
          </button>
        </div>
      </div>
    </AppLayout>
  )
}
