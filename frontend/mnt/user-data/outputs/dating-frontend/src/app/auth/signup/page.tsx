import Link from "next/link"
import { AuthShell, SignupForm } from "@/components/features/AuthForms"

export default function SignupPage() {
  return (
    <AuthShell
      title="Create your profile"
      subtitle="It's free — and it only takes a minute"
      footer={
        <>Already have an account?{" "}
          <Link href="/auth/login" className="text-rose-500 font-medium hover:underline">Sign in</Link>
        </>
      }
    >
      <SignupForm />
    </AuthShell>
  )
}
