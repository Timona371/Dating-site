"use client"
import Link from "next/link"
import { Heart, Sparkles, Shield, MessageCircle } from "lucide-react"

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#fdfaf6] overflow-x-hidden">

      {/* ── NAV ── */}
      <nav className="fixed top-0 inset-x-0 z-50 px-8 py-5 flex items-center justify-between backdrop-blur-sm bg-[#fdfaf6]/80 border-b border-[#e8ddd0]">
        <div className="font-display text-2xl font-semibold text-[#1c1510]">
          Lumi<span className="text-rose-500 italic">ère</span>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/auth/login" className="text-sm text-[#8a7060] hover:text-[#1c1510] transition-colors px-4 py-2">
            Sign in
          </Link>
          <Link href="/auth/signup" className="text-sm font-semibold bg-[#c94f6a] text-white px-5 py-2.5 rounded-full hover:bg-[#a83d57] transition-colors">
            Join free
          </Link>
        </div>
      </nav>

      {/* ── HERO ── */}
      <section className="pt-32 pb-24 px-6 max-w-6xl mx-auto">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          <div className="animate-fade-up">
            <div className="inline-flex items-center gap-2 text-xs font-mono tracking-widest uppercase text-rose-500 border border-rose-200 bg-rose-50 px-3 py-1.5 rounded-full mb-8">
              <Sparkles size={12} /> Meaningful connections
            </div>
            <h1 className="font-display text-[clamp(44px,6vw,80px)] font-light leading-[1.05] text-[#1c1510] mb-6">
              Find someone<br />
              <em className="text-rose-500">worth knowing.</em>
            </h1>
            <p className="text-lg text-[#8a7060] font-light leading-relaxed max-w-md mb-10">
              Lumière is a thoughtfully designed dating experience for people who value depth over swipes and real conversation over small talk.
            </p>
            <div className="flex items-center gap-4 flex-wrap">
              <Link href="/auth/signup" className="inline-flex items-center gap-2 bg-[#c94f6a] text-white font-semibold px-8 py-4 rounded-full text-base hover:bg-[#a83d57] transition-all hover:shadow-lg hover:shadow-rose-200 hover:-translate-y-0.5">
                <Heart size={16} fill="currentColor" /> Create your profile
              </Link>
              <span className="text-sm text-[#8a7060]">Free to join · No credit card</span>
            </div>
          </div>

          {/* Decorative card stack */}
          <div className="relative h-[520px] hidden lg:block animate-fade-in">
            {/* Card 3 - back */}
            <div className="absolute top-8 right-0 w-64 h-80 rounded-3xl bg-gradient-to-br from-amber-100 to-amber-200 rotate-6 shadow-xl" />
            {/* Card 2 - middle */}
            <div className="absolute top-4 right-8 w-64 h-80 rounded-3xl bg-gradient-to-br from-rose-100 to-rose-200 rotate-2 shadow-xl" />
            {/* Card 1 - front */}
            <div className="absolute top-0 right-16 w-64 h-80 rounded-3xl bg-gradient-to-br from-[#f8f0e8] to-[#f0e4d4] shadow-2xl overflow-hidden border border-[#e8ddd0]">
              <div className="h-48 bg-gradient-to-br from-rose-200 to-rose-300 relative">
                <div className="absolute bottom-4 left-4 right-4">
                  <div className="text-white font-display text-xl font-semibold">Sophie, 28</div>
                  <div className="text-white/80 text-sm">Paris, France · 2km away</div>
                </div>
              </div>
              <div className="p-4">
                <div className="text-sm text-[#8a7060] leading-relaxed line-clamp-3">
                  "Architect by day, amateur chef by night. Looking for someone to explore hidden restaurants with."
                </div>
                <div className="flex gap-2 mt-3">
                  {["Travel","Cooking","Art"].map(tag => (
                    <span key={tag} className="text-xs bg-rose-50 text-rose-500 px-2.5 py-1 rounded-full border border-rose-100">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>
            {/* Action buttons */}
            <div className="absolute bottom-8 right-8 flex gap-4">
              <button className="w-14 h-14 rounded-full bg-white shadow-lg border border-[#e8ddd0] flex items-center justify-center text-gray-400 hover:scale-110 transition-transform">✕</button>
              <button className="w-14 h-14 rounded-full bg-rose-500 shadow-lg shadow-rose-200 flex items-center justify-center text-white hover:scale-110 transition-transform animate-float">♥</button>
            </div>
          </div>
        </div>
      </section>

      {/* ── STATS ── */}
      <section className="py-16 bg-[#1c1510]">
        <div className="max-w-4xl mx-auto px-6 grid grid-cols-3 gap-8 text-center">
          {[
            { num: "2M+", label: "Active members" },
            { num: "180k", label: "Matches made" },
            { num: "94%", label: "Feel safe here" },
          ].map(s => (
            <div key={s.label}>
              <div className="font-display text-4xl text-rose-400 font-light">{s.num}</div>
              <div className="text-[#8a7060] text-sm mt-1">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── FEATURES ── */}
      <section className="py-24 px-6 max-w-5xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="font-display text-4xl font-light text-[#1c1510] mb-3">
            Built differently, <em className="text-rose-500">on purpose.</em>
          </h2>
          <p className="text-[#8a7060] max-w-md mx-auto">Every feature exists to help you connect — not to keep you endlessly swiping.</p>
        </div>
        <div className="grid md:grid-cols-3 gap-8">
          {[
            { icon: <Heart className="text-rose-500" size={24} />, title: "Quality matches", body: "Our algorithm prioritises compatibility over quantity. Fewer, better profiles in your feed every day." },
            { icon: <MessageCircle className="text-rose-500" size={24} />, title: "Real conversation", body: "Chat opens the moment you match. No gamification, no timers — just you and them." },
            { icon: <Shield className="text-rose-500" size={24} />, title: "Genuine safety", body: "Every profile is verified. Photo moderation, reporting, and a dedicated safety team protect you." },
          ].map(f => (
            <div key={f.title} className="p-8 rounded-2xl bg-white border border-[#e8ddd0] hover:border-rose-200 hover:shadow-lg hover:shadow-rose-50 transition-all">
              <div className="w-12 h-12 rounded-xl bg-rose-50 flex items-center justify-center mb-5">{f.icon}</div>
              <h3 className="font-display text-xl font-semibold text-[#1c1510] mb-2">{f.title}</h3>
              <p className="text-sm text-[#8a7060] leading-relaxed">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="py-24 px-6">
        <div className="max-w-2xl mx-auto text-center bg-gradient-to-br from-rose-500 to-rose-600 rounded-3xl p-16 text-white shadow-2xl shadow-rose-200">
          <h2 className="font-display text-4xl font-light mb-4">
            Your story starts here.
          </h2>
          <p className="text-rose-100 mb-8">Join thousands of people who found something real.</p>
          <Link href="/auth/signup" className="inline-block bg-white text-rose-600 font-semibold px-8 py-4 rounded-full hover:shadow-lg transition-all hover:-translate-y-0.5">
            Start for free →
          </Link>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="py-10 border-t border-[#e8ddd0] text-center text-sm text-[#8a7060]">
        <div className="font-display text-lg font-semibold text-[#1c1510] mb-2">Lumière</div>
        <div className="flex justify-center gap-6 mt-3">
          {["Privacy Policy", "Terms of Service", "Safety", "Contact"].map(l => (
            <a key={l} href="#" className="hover:text-[#1c1510] transition-colors">{l}</a>
          ))}
        </div>
        <div className="mt-4 text-xs">© 2026 Lumière. All rights reserved.</div>
      </footer>
    </div>
  )
}
