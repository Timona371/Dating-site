import Link from "next/link"
import { AuthShell, LoginForm } from "@/components/features/AuthForms"

export default function LoginPage() {
  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to continue your journey"
      footer={
        <>Don't have an account?{" "}
          <Link href="/auth/signup" className="text-rose-500 font-medium hover:underline">Join Lumière</Link>
        </>
      }
    >
      <LoginForm />
    </AuthShell>
  )
}
