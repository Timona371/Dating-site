import Link from "next/link"
import { AuthShell, SignupForm } from "@/components/features/AuthForms"

export default function SignupPage() {
  return (
    <AuthShell
      title="Create your account"
      subtitle="It only takes a minute"
      footer={
        <>
          Already have an account? <Link className="text-rose-500 hover:underline" href="/auth/login">Sign in</Link>
        </>
      }
    >
      <SignupForm />
    </AuthShell>
  )
}
