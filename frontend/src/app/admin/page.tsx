"use client"
import AppLayout from "@/components/layout/AppLayout"

export default function AdminPage() {
  return (
    <AppLayout>
      <div className="p-8">
        <h1 className="font-display text-3xl text-[#1c1510] mb-2">Admin</h1>
        <p className="text-sm text-[#8a7060]">
          Admin dashboard placeholder. Use the `/api/admin/*` endpoints.
        </p>
      </div>
    </AppLayout>
  )
}
