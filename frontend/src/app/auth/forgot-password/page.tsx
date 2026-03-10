import Link from "next/link"

export default function ForgotPasswordPage() {
  return (
    <div className="min-h-screen bg-[#fdfaf6] flex items-center justify-center p-8">
      <div className="max-w-md w-full bg-white border border-[#e8ddd0] rounded-2xl p-8">
        <h1 className="font-display text-2xl text-[#1c1510] mb-2">Reset password</h1>
        <p className="text-sm text-[#8a7060] mb-6">
          Password reset is not wired yet. Implement an endpoint and form when ready.
        </p>
        <Link href="/auth/login" className="text-rose-500 hover:underline text-sm">
          Back to login
        </Link>
      </div>
    </div>
  )
}
