"use client"
import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import toast from "react-hot-toast"
import { Eye, EyeOff, Heart } from "lucide-react"
import { authApi } from "@/lib/api"

/* ── Shared field component ── */
function Field({
  label, type = "text", value, onChange, placeholder, required, hint
}: {
  label: string; type?: string; value: string
  onChange: (v: string) => void; placeholder?: string
  required?: boolean; hint?: string
}) {
  const [show, setShow] = useState(false)
  const isPassword = type === "password"
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-medium text-[#4a3828]">{label}</label>
      <div className="relative">
        <input
          type={isPassword ? (show ? "text" : "password") : type}
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          required={required}
          className="w-full px-4 py-3 rounded-xl border border-[#e8ddd0] bg-white text-[#1c1510] placeholder:text-[#c4b0a0] focus:outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-100 transition-all text-sm"
        />
        {isPassword && (
          <button type="button" onClick={() => setShow(!show)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#c4b0a0] hover:text-[#8a7060]">
            {show ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        )}
      </div>
      {hint && <p className="text-xs text-[#8a7060]">{hint}</p>}
    </div>
  )
}

/* ── LOGIN ── */
export function LoginForm() {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)

  function formatError(err: any): string {
    const detail = err?.response?.data?.detail
    if (Array.isArray(detail)) {
      const first = detail[0]
      if (typeof first === "string") return first
      if (first?.msg) return first.msg
      return "Invalid input"
    }
    if (typeof detail === "string") return detail
    if (err?.message?.includes("Network Error")) {
      return "Backend unreachable. Is the API running on http://localhost:8000?"
    }
    return "Request failed"
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    try {
      await authApi.login(email, password)
      toast.success("Welcome back!")
      router.push("/discover")
    } catch (err: any) {
      toast.error(formatError(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <Field label="Email" type="email" value={email} onChange={setEmail} placeholder="you@example.com" required />
      <Field label="Password" type="password" value={password} onChange={setPassword} placeholder="••••••••" required />
      <Link href="/auth/forgot-password" className="text-xs text-rose-500 hover:underline self-end -mt-2">
        Forgot password?
      </Link>
      <button type="submit" disabled={loading}
        className="w-full py-3.5 rounded-xl bg-rose-500 text-white font-semibold hover:bg-rose-600 transition-all hover:shadow-lg hover:shadow-rose-100 disabled:opacity-60 disabled:cursor-not-allowed">
        {loading ? "Signing in…" : "Sign in"}
      </button>
    </form>
  )
}

/* ── SIGNUP ── */
export function SignupForm() {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [birthDate, setBirthDate] = useState("")
  const [agreed, setAgreed] = useState(false)
  const [loading, setLoading] = useState(false)

  function formatError(err: any): string {
    const detail = err?.response?.data?.detail
    if (Array.isArray(detail)) {
      const first = detail[0]
      if (typeof first === "string") return first
      if (first?.msg) return first.msg
      return "Invalid input"
    }
    if (typeof detail === "string") return detail
    if (err?.message?.includes("Network Error")) {
      return "Backend unreachable. Is the API running on http://localhost:8000?"
    }
    return "Signup failed"
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!agreed) return toast.error("Please accept the terms to continue")
    setLoading(true)
    try {
      await authApi.signup({ email, password, birth_date: birthDate })
      toast.success("Account created! Check your email to verify.")
      router.push("/auth/login?verified=pending")
    } catch (err: any) {
      toast.error(formatError(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <Field label="Email" type="email" value={email} onChange={setEmail} placeholder="you@example.com" required />
      <Field label="Password" type="password" value={password} onChange={setPassword}
        placeholder="Min 8 chars, 1 uppercase, 1 number" required
        hint="Must be at least 8 characters with a number and uppercase letter" />
      <Field label="Date of birth" type="date" value={birthDate} onChange={setBirthDate} required
        hint="You must be 18 or older to use Lumière" />
      <label className="flex items-start gap-3 cursor-pointer">
        <input type="checkbox" checked={agreed} onChange={e => setAgreed(e.target.checked)}
          className="mt-0.5 w-4 h-4 rounded border-[#e8ddd0] accent-rose-500" />
        <span className="text-xs text-[#8a7060] leading-relaxed">
          I agree to the{" "}
          <a href="/terms" className="text-rose-500 hover:underline">Terms of Service</a> and{" "}
          <a href="/privacy" className="text-rose-500 hover:underline">Privacy Policy</a>.
          I confirm I am 18 or older.
        </span>
      </label>
      <button type="submit" disabled={loading}
        className="w-full py-3.5 rounded-xl bg-rose-500 text-white font-semibold hover:bg-rose-600 transition-all hover:shadow-lg hover:shadow-rose-100 disabled:opacity-60">
        {loading ? "Creating account…" : "Create free account"}
      </button>
    </form>
  )
}

/* ── Auth shell layout ── */
export function AuthShell({
  title, subtitle, children, footer
}: {
  title: string; subtitle: string
  children: React.ReactNode; footer: React.ReactNode
}) {
  return (
    <div className="min-h-screen bg-[#fdfaf6] flex">
      {/* Left panel */}
      <div className="hidden lg:flex flex-col justify-between w-1/2 bg-gradient-to-br from-[#1c1510] to-[#2e1f18] p-16 text-white">
        <Link href="/" className="font-display text-2xl font-semibold">
          Lumi<span className="text-rose-400 italic">ère</span>
        </Link>
        <div>
          <div className="w-12 h-1 bg-rose-500 mb-8 rounded-full" />
          <blockquote className="font-display text-3xl font-light leading-relaxed text-white/90 italic">
            "The meeting of two personalities is like the contact of two chemical substances."
          </blockquote>
          <cite className="block mt-4 text-sm text-white/40 not-italic">— Carl Jung</cite>
        </div>
        <div className="flex gap-3 flex-wrap">
          {["Verified profiles", "Real connections", "Your privacy first"].map(t => (
            <span key={t} className="text-xs bg-white/10 px-3 py-1.5 rounded-full text-white/70 border border-white/10">
              {t}
            </span>
          ))}
        </div>
      </div>

      {/* Right form panel */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-sm">
          <Link href="/" className="flex lg:hidden items-center gap-2 font-display text-xl font-semibold text-[#1c1510] mb-8">
            <Heart size={18} className="text-rose-500" fill="currentColor" />
            Lumière
          </Link>
          <h1 className="font-display text-3xl font-semibold text-[#1c1510] mb-1">{title}</h1>
          <p className="text-sm text-[#8a7060] mb-8">{subtitle}</p>
          {children}
          <div className="mt-6 text-center text-sm text-[#8a7060]">{footer}</div>
        </div>
      </div>
    </div>
  )
}
