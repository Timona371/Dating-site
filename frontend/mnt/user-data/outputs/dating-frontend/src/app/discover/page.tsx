"use client"
import { useEffect, useState, useRef } from "react"
import AppLayout from "@/components/layout/AppLayout"
import { matchApi } from "@/lib/api"
import toast from "react-hot-toast"
import { Heart, X, Star, MapPin, Info } from "lucide-react"
import clsx from "clsx"

type Profile = {
  user_id: string; name: string; age: number
  bio: string; photos: string[]; interests: string[]
  location_name: string; distance_km: number; looking_for: string
}

export default function DiscoverPage() {
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [current, setCurrent] = useState(0)
  const [loading, setLoading] = useState(true)
  const [swipeDir, setSwipeDir] = useState<"left" | "right" | null>(null)
  const [showBio, setShowBio] = useState(false)
  const [photoIdx, setPhotoIdx] = useState(0)
  const cardRef = useRef<HTMLDivElement>(null)

  useEffect(() => { load() }, [])

  async function load() {
    setLoading(true)
    try {
      const { data } = await matchApi.getDiscovery()
      setProfiles(data.items)
    } catch {
      toast.error("Couldn't load profiles")
    } finally { setLoading(false) }
  }

  async function handleAction(action: "like" | "pass" | "super") {
    if (!profiles[current]) return
    const profile = profiles[current]
    setSwipeDir(action === "pass" ? "left" : "right")

    setTimeout(async () => {
      if (action !== "pass") {
        try {
          const { data } = await matchApi.like(profile.user_id, action === "super")
          if (data.is_match) {
            toast("💕 It's a match!", {
              icon: "✨",
              style: { fontFamily: "'DM Sans', sans-serif", fontWeight: 600 }
            })
          }
        } catch (err: any) {
          if (err.response?.status === 429) toast.error("Daily like limit reached — upgrade to Premium!")
        }
      }
      setCurrent(c => c + 1)
      setSwipeDir(null)
      setShowBio(false)
      setPhotoIdx(0)
    }, 380)
  }

  const profile = profiles[current]

  return (
    <AppLayout>
      <div className="flex-1 flex flex-col items-center justify-center p-6 pb-20 md:pb-6">

        {/* Header */}
        <div className="w-full max-w-sm mb-6 flex items-center justify-between">
          <div>
            <h1 className="font-display text-2xl font-semibold text-[#1c1510]">Discover</h1>
            <p className="text-sm text-[#8a7060]">{profiles.length - current} profiles near you</p>
          </div>
        </div>

        {loading ? (
          <div className="w-full max-w-sm h-[480px] rounded-3xl bg-[#f0e4d4] animate-pulse" />
        ) : !profile ? (
          <div className="text-center py-20">
            <div className="text-5xl mb-4">🌸</div>
            <h2 className="font-display text-2xl font-light text-[#1c1510] mb-2">You've seen everyone!</h2>
            <p className="text-[#8a7060] text-sm mb-6">Check back later or update your preferences.</p>
            <button onClick={load} className="px-6 py-3 bg-rose-500 text-white rounded-full text-sm font-semibold hover:bg-rose-600 transition-colors">
              Refresh
            </button>
          </div>
        ) : (
          <>
            {/* Card */}
            <div
              ref={cardRef}
              className={clsx(
                "relative w-full max-w-sm rounded-3xl overflow-hidden shadow-2xl shadow-rose-100 select-none cursor-grab active:cursor-grabbing bg-white",
                swipeDir === "left" && "swipe-left",
                swipeDir === "right" && "swipe-right",
              )}
              style={{ height: 480 }}
            >
              {/* Photo */}
              <div className="h-full bg-gradient-to-br from-rose-100 to-amber-50 relative">
                {profile.photos?.[photoIdx] ? (
                  <img src={profile.photos[photoIdx]} alt={profile.name}
                    className="w-full h-full object-cover" draggable={false} />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-6xl">🌸</div>
                )}

                {/* Photo dots */}
                {profile.photos?.length > 1 && (
                  <div className="absolute top-3 inset-x-3 flex gap-1.5">
                    {profile.photos.map((_, i) => (
                      <div key={i} onClick={() => setPhotoIdx(i)}
                        className={clsx("flex-1 h-1 rounded-full cursor-pointer transition-all",
                          i === photoIdx ? "bg-white" : "bg-white/40")} />
                    ))}
                  </div>
                )}

                {/* Tap zones for photo nav */}
                <div className="absolute inset-0 flex">
                  <div className="flex-1" onClick={() => setPhotoIdx(i => Math.max(0, i - 1))} />
                  <div className="flex-1" onClick={() => setPhotoIdx(i => Math.min((profile.photos?.length ?? 1) - 1, i + 1))} />
                </div>

                {/* Gradient overlay */}
                <div className="absolute bottom-0 inset-x-0 h-48 bg-gradient-to-t from-black/70 to-transparent" />

                {/* Info */}
                <div className="absolute bottom-0 inset-x-0 p-5">
                  <div className="flex items-end justify-between">
                    <div>
                      <div className="text-white font-display text-2xl font-semibold">
                        {profile.name}, {profile.age}
                      </div>
                      {profile.location_name && (
                        <div className="flex items-center gap-1 text-white/70 text-xs mt-0.5">
                          <MapPin size={11} />
                          {profile.location_name}
                          {profile.distance_km && ` · ${profile.distance_km}km`}
                        </div>
                      )}
                    </div>
                    <button onClick={() => setShowBio(!showBio)}
                      className="w-9 h-9 rounded-full bg-white/20 backdrop-blur flex items-center justify-center text-white hover:bg-white/30 transition-colors">
                      <Info size={16} />
                    </button>
                  </div>

                  {/* Bio drawer */}
                  {showBio && (
                    <div className="mt-3 bg-white/10 backdrop-blur-sm rounded-2xl p-4 animate-fade-up">
                      {profile.bio && <p className="text-white text-sm leading-relaxed mb-3">{profile.bio}</p>}
                      <div className="flex flex-wrap gap-2">
                        {profile.interests?.map(tag => (
                          <span key={tag} className="text-xs bg-white/20 text-white px-2.5 py-1 rounded-full">{tag}</span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex items-center gap-5 mt-6">
              <button onClick={() => handleAction("pass")}
                className="w-14 h-14 rounded-full bg-white border-2 border-[#e8ddd0] flex items-center justify-center text-gray-400 shadow-md hover:scale-110 hover:border-gray-300 transition-all">
                <X size={22} />
              </button>
              <button onClick={() => handleAction("super")}
                className="w-12 h-12 rounded-full bg-amber-400 flex items-center justify-center text-white shadow-md hover:scale-110 transition-all shadow-amber-200">
                <Star size={18} fill="currentColor" />
              </button>
              <button onClick={() => handleAction("like")}
                className="w-14 h-14 rounded-full bg-rose-500 flex items-center justify-center text-white shadow-lg shadow-rose-200 hover:scale-110 hover:bg-rose-600 transition-all">
                <Heart size={22} fill="currentColor" />
              </button>
            </div>

            {/* Hint */}
            <p className="text-xs text-[#c4b0a0] mt-4 font-mono">tap photo to browse · tap ℹ to read bio</p>
          </>
        )}
      </div>
    </AppLayout>
  )
}
