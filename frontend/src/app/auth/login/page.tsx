import Link from "next/link"
import { AuthShell, LoginForm } from "@/components/features/AuthForms"

export default function LoginPage() {
  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to continue your conversation"
      footer={
        <>
          New here? <Link className="text-rose-500 hover:underline" href="/auth/signup">Create an account</Link>
        </>
      }
    >
      <LoginForm />
    </AuthShell>
  )
}
