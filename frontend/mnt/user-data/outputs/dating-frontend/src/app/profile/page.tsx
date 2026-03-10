"use client"
import { useEffect, useState, useCallback } from "react"
import AppLayout from "@/components/layout/AppLayout"
import { profileApi } from "@/lib/api"
import toast from "react-hot-toast"
import { useDropzone } from "react-dropzone"
import { Upload, X, Loader2, User, MapPin, Heart } from "lucide-react"
import clsx from "clsx"

const INTERESTS = [
  "Travel","Cooking","Music","Art","Fitness","Reading","Gaming","Photography",
  "Hiking","Dancing","Film","Coffee","Wine","Yoga","Tech","Fashion","Nature","Sport",
]

const LOOKING_FOR = ["Relationship","Something casual","New friends","Not sure yet"]

export default function ProfilePage() {
  const [profile, setProfile] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [step, setStep] = useState(0) // 0=photos, 1=basics, 2=preferences
  const [form, setForm] = useState({
    name: "", gender: "", bio: "", looking_for: "",
    interested_in: [] as string[], interests: [] as string[],
    location_name: "", lat: 0, lng: 0,
    max_distance_km: 50, min_age_pref: 18, max_age_pref: 60,
  })
  const [uploading, setUploading] = useState(false)

  useEffect(() => {
    profileApi.getMe()
      .then(({ data }) => { setProfile(data); populateForm(data) })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  function populateForm(p: any) {
    setForm({
      name: p.name || "", gender: p.gender || "", bio: p.bio || "",
      looking_for: p.looking_for || "", interested_in: p.interested_in || [],
      interests: p.interests || [], location_name: p.location_name || "",
      lat: p.lat || 0, lng: p.lng || 0,
      max_distance_km: p.max_distance_km || 50,
      min_age_pref: p.min_age_pref || 18, max_age_pref: p.max_age_pref || 60,
    })
  }

  const onDrop = useCallback(async (files: File[]) => {
    if (!files[0]) return
    setUploading(true)
    try {
      const { data } = await profileApi.uploadPhoto(files[0])
      setProfile((p: any) => ({ ...p, photos: [...(p?.photos || []), data.url] }))
      toast.success("Photo uploaded!")
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Upload failed")
    } finally { setUploading(false) }
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, accept: { "image/*": [] }, maxFiles: 1
  })

  async function save() {
    setSaving(true)
    try {
      if (profile?.id) {
        await profileApi.update(form)
      } else {
        await profileApi.create(form)
      }
      toast.success("Profile saved!")
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Save failed")
    } finally { setSaving(false) }
  }

  function toggleInterest(tag: string) {
    setForm(f => ({
      ...f,
      interests: f.interests.includes(tag)
        ? f.interests.filter(i => i !== tag)
        : [...f.interests, tag]
    }))
  }

  function toggleGenderPref(g: string) {
    setForm(f => ({
      ...f,
      interested_in: f.interested_in.includes(g)
        ? f.interested_in.filter(i => i !== g)
        : [...f.interested_in, g]
    }))
  }

  const STEPS = ["Photos", "About you", "Preferences"]

  if (loading) return (
    <AppLayout>
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="animate-spin text-rose-400" size={32} />
      </div>
    </AppLayout>
  )

  return (
    <AppLayout>
      <div className="flex-1 overflow-y-auto pb-20 md:pb-6">
        <div className="max-w-xl mx-auto px-6 py-8">

          {/* Header */}
          <h1 className="font-display text-3xl font-semibold text-[#1c1510] mb-1">
            {profile ? "Edit profile" : "Set up your profile"}
          </h1>
          <p className="text-sm text-[#8a7060] mb-8">
            {profile ? "Keep your profile up to date" : "Tell people who you are"}
          </p>

          {/* Step tabs */}
          <div className="flex gap-1 bg-[#f5ede4] rounded-xl p-1 mb-8">
            {STEPS.map((s, i) => (
              <button key={s} onClick={() => setStep(i)}
                className={clsx(
                  "flex-1 py-2 rounded-lg text-sm font-medium transition-all",
                  step === i
                    ? "bg-white text-rose-600 shadow-sm"
                    : "text-[#8a7060] hover:text-[#1c1510]"
                )}>
                {s}
              </button>
            ))}
          </div>

          {/* ── STEP 0: Photos ── */}
          {step === 0 && (
            <div className="animate-fade-up">
              <p className="text-sm text-[#8a7060] mb-4">Add up to 6 photos. Your first photo is your main photo.</p>
              <div className="grid grid-cols-3 gap-3 mb-4">
                {(profile?.photos || []).map((url: string, i: number) => (
                  <div key={i} className="relative aspect-square rounded-2xl overflow-hidden group">
                    <img src={url} className="w-full h-full object-cover" />
                    <button onClick={async () => {
                      await profileApi.deletePhoto(i)
                      setProfile((p: any) => ({ ...p, photos: p.photos.filter((_: any, idx: number) => idx !== i) }))
                    }} className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/60 text-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <X size={12} />
                    </button>
                    {i === 0 && (
                      <span className="absolute bottom-2 left-2 text-xs bg-rose-500 text-white px-2 py-0.5 rounded-full">Main</span>
                    )}
                  </div>
                ))}

                {(profile?.photos?.length || 0) < 6 && (
                  <div {...getRootProps()} className={clsx(
                    "aspect-square rounded-2xl border-2 border-dashed flex flex-col items-center justify-center cursor-pointer transition-all",
                    isDragActive ? "border-rose-400 bg-rose-50" : "border-[#e8ddd0] hover:border-rose-300 hover:bg-rose-50"
                  )}>
                    <input {...getInputProps()} />
                    {uploading
                      ? <Loader2 size={20} className="text-rose-400 animate-spin" />
                      : <><Upload size={20} className="text-[#c4b0a0] mb-1" /><span className="text-xs text-[#c4b0a0]">Add photo</span></>
                    }
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── STEP 1: Basics ── */}
          {step === 1 && (
            <div className="animate-fade-up space-y-5">
              <div>
                <label className="text-sm font-medium text-[#4a3828] block mb-1.5">Display name</label>
                <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="Your first name"
                  className="w-full px-4 py-3 rounded-xl border border-[#e8ddd0] text-sm focus:outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-100" />
              </div>
              <div>
                <label className="text-sm font-medium text-[#4a3828] block mb-1.5">Gender</label>
                <div className="flex gap-2 flex-wrap">
                  {["Man","Woman","Non-binary","Other"].map(g => (
                    <button key={g} type="button" onClick={() => setForm(f => ({ ...f, gender: g }))}
                      className={clsx(
                        "px-4 py-2 rounded-full text-sm border transition-all",
                        form.gender === g
                          ? "bg-rose-500 text-white border-rose-500"
                          : "border-[#e8ddd0] text-[#8a7060] hover:border-rose-300"
                      )}>{g}</button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-[#4a3828] block mb-1.5">Bio</label>
                <textarea value={form.bio} onChange={e => setForm(f => ({ ...f, bio: e.target.value }))}
                  rows={4} placeholder="Tell people about yourself…"
                  className="w-full px-4 py-3 rounded-xl border border-[#e8ddd0] text-sm focus:outline-none focus:border-rose-400 resize-none" />
                <p className="text-xs text-[#c4b0a0] mt-1">{form.bio.length}/500</p>
              </div>
              <div>
                <label className="text-sm font-medium text-[#4a3828] block mb-2">I'm looking for</label>
                <div className="flex gap-2 flex-wrap">
                  {LOOKING_FOR.map(l => (
                    <button key={l} onClick={() => setForm(f => ({ ...f, looking_for: l }))}
                      className={clsx(
                        "px-4 py-2 rounded-full text-sm border transition-all",
                        form.looking_for === l
                          ? "bg-rose-500 text-white border-rose-500"
                          : "border-[#e8ddd0] text-[#8a7060] hover:border-rose-300"
                      )}>{l}</button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-[#4a3828] block mb-2">Interests</label>
                <div className="flex flex-wrap gap-2">
                  {INTERESTS.map(tag => (
                    <button key={tag} onClick={() => toggleInterest(tag)}
                      className={clsx(
                        "px-3 py-1.5 rounded-full text-xs border transition-all",
                        form.interests.includes(tag)
                          ? "bg-rose-100 text-rose-600 border-rose-200"
                          : "border-[#e8ddd0] text-[#8a7060] hover:border-rose-200"
                      )}>{tag}</button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ── STEP 2: Preferences ── */}
          {step === 2 && (
            <div className="animate-fade-up space-y-6">
              <div>
                <label className="text-sm font-medium text-[#4a3828] block mb-2">Interested in</label>
                <div className="flex gap-2 flex-wrap">
                  {["Men","Women","Everyone","Non-binary"].map(g => (
                    <button key={g} onClick={() => toggleGenderPref(g.toLowerCase())}
                      className={clsx(
                        "px-4 py-2 rounded-full text-sm border transition-all",
                        form.interested_in.includes(g.toLowerCase())
                          ? "bg-rose-500 text-white border-rose-500"
                          : "border-[#e8ddd0] text-[#8a7060] hover:border-rose-300"
                      )}>{g}</button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-[#4a3828] flex items-center gap-2 mb-2">
                  <MapPin size={14} /> Location
                </label>
                <input value={form.location_name} onChange={e => setForm(f => ({ ...f, location_name: e.target.value }))}
                  placeholder="City, Country"
                  className="w-full px-4 py-3 rounded-xl border border-[#e8ddd0] text-sm focus:outline-none focus:border-rose-400" />
              </div>
              <div>
                <label className="text-sm font-medium text-[#4a3828] block mb-2">
                  Maximum distance: <span className="text-rose-500">{form.max_distance_km}km</span>
                </label>
                <input type="range" min={5} max={200} value={form.max_distance_km}
                  onChange={e => setForm(f => ({ ...f, max_distance_km: +e.target.value }))}
                  className="w-full accent-rose-500" />
              </div>
              <div>
                <label className="text-sm font-medium text-[#4a3828] block mb-2">
                  Age range: <span className="text-rose-500">{form.min_age_pref}–{form.max_age_pref}</span>
                </label>
                <div className="flex gap-4">
                  <div className="flex-1">
                    <span className="text-xs text-[#8a7060] mb-1 block">Min age</span>
                    <input type="range" min={18} max={80} value={form.min_age_pref}
                      onChange={e => setForm(f => ({ ...f, min_age_pref: +e.target.value }))}
                      className="w-full accent-rose-500" />
                  </div>
                  <div className="flex-1">
                    <span className="text-xs text-[#8a7060] mb-1 block">Max age</span>
                    <input type="range" min={18} max={99} value={form.max_age_pref}
                      onChange={e => setForm(f => ({ ...f, max_age_pref: +e.target.value }))}
                      className="w-full accent-rose-500" />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Save / Next */}
          <div className="flex gap-3 mt-8">
            {step < 2 ? (
              <button onClick={() => setStep(s => s + 1)}
                className="flex-1 py-3.5 rounded-xl bg-rose-500 text-white font-semibold hover:bg-rose-600 transition-colors">
                Continue →
              </button>
            ) : (
              <button onClick={save} disabled={saving}
                className="flex-1 py-3.5 rounded-xl bg-rose-500 text-white font-semibold hover:bg-rose-600 transition-colors disabled:opacity-60">
                {saving ? "Saving…" : "Save profile"}
              </button>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  )
}
