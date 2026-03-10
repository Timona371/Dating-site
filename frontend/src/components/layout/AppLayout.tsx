"use client"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Heart, Compass, MessageCircle, User, LogOut, Shield } from "lucide-react"
import { authApi } from "@/lib/api"
import clsx from "clsx"

const NAV = [
  { href: "/discover",  icon: Compass,        label: "Discover" },
  { href: "/matches",   icon: Heart,          label: "Matches" },
  { href: "/messages",  icon: MessageCircle,  label: "Messages" },
  { href: "/profile",   icon: User,           label: "Profile" },
]

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const path = usePathname()

  return (
    <div className="min-h-screen bg-[#fdfaf6] flex">
      {/* ── SIDEBAR (desktop) ── */}
      <aside className="hidden md:flex flex-col w-64 border-r border-[#e8ddd0] bg-white sticky top-0 h-screen">
        <div className="px-6 py-6 border-b border-[#e8ddd0]">
          <Link href="/discover" className="font-display text-xl font-semibold text-[#1c1510]">
            Lumi<span className="text-rose-500 italic">ère</span>
          </Link>
        </div>

        <nav className="flex-1 py-4 px-3">
          {NAV.map(({ href, icon: Icon, label }) => (
            <Link key={href} href={href}
              className={clsx(
                "flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all mb-1",
                path.startsWith(href)
                  ? "bg-rose-50 text-rose-600 border border-rose-100"
                  : "text-[#8a7060] hover:bg-[#fdfaf6] hover:text-[#1c1510]"
              )}>
              <Icon size={18} />
              {label}
            </Link>
          ))}
        </nav>

        <div className="p-4 border-t border-[#e8ddd0] flex flex-col gap-1">
          <Link href="/admin" className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs text-[#8a7060] hover:bg-[#fdfaf6] transition-colors">
            <Shield size={15} /> Admin panel
          </Link>
          <button onClick={authApi.logout}
            className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs text-[#8a7060] hover:bg-rose-50 hover:text-rose-500 transition-colors w-full text-left">
            <LogOut size={15} /> Sign out
          </button>
        </div>
      </aside>

      {/* ── MAIN ── */}
      <main className="flex-1 flex flex-col min-h-screen">
        {children}
      </main>

      {/* ── BOTTOM NAV (mobile) ── */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-white border-t border-[#e8ddd0] flex z-40">
        {NAV.map(({ href, icon: Icon, label }) => (
          <Link key={href} href={href}
            className={clsx(
              "flex-1 flex flex-col items-center py-3 gap-1 text-xs transition-colors",
              path.startsWith(href) ? "text-rose-500" : "text-[#8a7060]"
            )}>
            <Icon size={20} />
            {label}
          </Link>
        ))}
      </nav>
    </div>
  )
}
