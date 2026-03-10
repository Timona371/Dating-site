"use client"
import { useEffect, useState } from "react"
import AppLayout from "@/components/layout/AppLayout"
import { profileApi } from "@/lib/api"
import toast from "react-hot-toast"

interface ProfileForm {
  name: string
  gender: string
  interested_in: string[]
  bio: string
  looking_for: string
  interests: string
  location_name: string
  lat: string
  lng: string
  max_distance_km: string
  min_age_pref: string
  max_age_pref: string
  is_visible: boolean
}

const emptyForm: ProfileForm = {
  name: "",
  gender: "",
  interested_in: [],
  bio: "",
  looking_for: "",
  interests: "",
  location_name: "",
  lat: "",
  lng: "",
  max_distance_km: "50",
  min_age_pref: "18",
  max_age_pref: "99",
  is_visible: true,
}

function splitList(v: string) {
  return v.split(",").map((s) => s.trim()).filter(Boolean)
}

const GENDER_OPTIONS = ["man", "woman", "non-binary", "other"]
const INTEREST_OPTIONS = ["men", "women", "non-binary", "everyone"]
const LOOKING_FOR_OPTIONS = ["relationship", "casual", "friends", "unsure"]

function toggleInList(list: string[], value: string) {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value]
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

export default function ProfilePage() {
  const [form, setForm] = useState<ProfileForm>(emptyForm)
  const [hasProfile, setHasProfile] = useState(false)
  const [loading, setLoading] = useState(true)

  async function load() {
    setLoading(true)
    try {
      const { data } = await profileApi.getMe()
      setHasProfile(true)
      setForm({
        name: data.name || "",
        gender: data.gender || "",
        interested_in: data.interested_in || [],
        bio: data.bio || "",
        looking_for: data.looking_for || "",
        interests: (data.interests || []).join(", "),
        location_name: data.location_name || "",
        lat: data.lat?.toString() || "",
        lng: data.lng?.toString() || "",
        max_distance_km: data.max_distance_km?.toString() || "50",
        min_age_pref: data.min_age_pref?.toString() || "18",
        max_age_pref: data.max_age_pref?.toString() || "99",
        is_visible: Boolean(data.is_visible),
      })
    } catch (err: any) {
      if (err.response?.status === 404) {
        setHasProfile(false)
      } else {
        toast.error(errorMessage(err, "Failed to load profile"))
      }
    } finally {
      setLoading(false)
    }
  }

  async function save() {
    const payload = {
      name: form.name,
      gender: form.gender,
      interested_in: form.interested_in,
      bio: form.bio || null,
      looking_for: form.looking_for || null,
      interests: splitList(form.interests),
      location_name: form.location_name || null,
      lat: form.lat ? Number(form.lat) : null,
      lng: form.lng ? Number(form.lng) : null,
      max_distance_km: Number(form.max_distance_km) || 50,
      min_age_pref: Number(form.min_age_pref) || 18,
      max_age_pref: Number(form.max_age_pref) || 99,
      is_visible: form.is_visible,
    }

    try {
      if (hasProfile) {
        await profileApi.update(payload)
        toast.success("Profile updated")
      } else {
        await profileApi.create(payload)
        toast.success("Profile created")
        setHasProfile(true)
      }
    } catch (err: any) {
      toast.error(errorMessage(err, "Save failed"))
    }
  }

  useEffect(() => {
    load()
  }, [])

  if (loading) {
    return (
      <AppLayout>
        <div className="p-8 text-sm text-[#8a7060]">Loading...</div>
      </AppLayout>
    )
  }

  return (
    <AppLayout>
      <div className="p-8 max-w-2xl">
        <h1 className="font-display text-3xl text-[#1c1510] mb-6">Profile</h1>
        <div className="grid gap-4">
          <input className="border border-[#e8ddd0] rounded-xl px-3 py-2 text-sm" placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />

          <div className="grid gap-2">
            <label className="text-xs text-[#8a7060]">Gender</label>
            <select
              className="border border-[#e8ddd0] rounded-xl px-3 py-2 text-sm bg-white"
              value={form.gender}
              onChange={(e) => setForm({ ...form, gender: e.target.value })}
            >
              <option value="">Select gender</option>
              {GENDER_OPTIONS.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </div>

          <div className="grid gap-2">
            <label className="text-xs text-[#8a7060]">Interested in</label>
            <div className="flex flex-wrap gap-2">
              {INTEREST_OPTIONS.map((opt) => (
                <label key={opt} className="text-xs text-[#4a3828] flex items-center gap-2 border border-[#e8ddd0] rounded-full px-3 py-2">
                  <input
                    type="checkbox"
                    checked={form.interested_in.includes(opt)}
                    onChange={() => setForm({ ...form, interested_in: toggleInList(form.interested_in, opt) })}
                  />
                  {opt}
                </label>
              ))}
            </div>
          </div>

          <div className="grid gap-2">
            <label className="text-xs text-[#8a7060]">Looking for</label>
            <select
              className="border border-[#e8ddd0] rounded-xl px-3 py-2 text-sm bg-white"
              value={form.looking_for}
              onChange={(e) => setForm({ ...form, looking_for: e.target.value })}
            >
              <option value="">Select</option>
              {LOOKING_FOR_OPTIONS.map((v) => (
                <option key={v} value={v}>{v}</option>
              ))}
            </select>
          </div>
          <textarea className="border border-[#e8ddd0] rounded-xl px-3 py-2 text-sm" placeholder="Bio" value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
          <input className="border border-[#e8ddd0] rounded-xl px-3 py-2 text-sm" placeholder="Interests (comma separated)" value={form.interests} onChange={(e) => setForm({ ...form, interests: e.target.value })} />
          <input className="border border-[#e8ddd0] rounded-xl px-3 py-2 text-sm" placeholder="Location name" value={form.location_name} onChange={(e) => setForm({ ...form, location_name: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <input className="border border-[#e8ddd0] rounded-xl px-3 py-2 text-sm" placeholder="Latitude" value={form.lat} onChange={(e) => setForm({ ...form, lat: e.target.value })} />
            <input className="border border-[#e8ddd0] rounded-xl px-3 py-2 text-sm" placeholder="Longitude" value={form.lng} onChange={(e) => setForm({ ...form, lng: e.target.value })} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <input className="border border-[#e8ddd0] rounded-xl px-3 py-2 text-sm" placeholder="Max distance (km)" value={form.max_distance_km} onChange={(e) => setForm({ ...form, max_distance_km: e.target.value })} />
            <input className="border border-[#e8ddd0] rounded-xl px-3 py-2 text-sm" placeholder="Min age" value={form.min_age_pref} onChange={(e) => setForm({ ...form, min_age_pref: e.target.value })} />
            <input className="border border-[#e8ddd0] rounded-xl px-3 py-2 text-sm" placeholder="Max age" value={form.max_age_pref} onChange={(e) => setForm({ ...form, max_age_pref: e.target.value })} />
          </div>
          <label className="text-sm text-[#4a3828] flex items-center gap-2">
            <input type="checkbox" checked={form.is_visible} onChange={(e) => setForm({ ...form, is_visible: e.target.checked })} />
            Visible in discovery
          </label>
          <button onClick={save} className="mt-2 px-4 py-2 rounded-xl bg-[#c94f6a] text-white text-sm">
            {hasProfile ? "Update profile" : "Create profile"}
          </button>
        </div>
      </div>
    </AppLayout>
  )
}
