"use client"
import { useEffect, useMemo, useState } from "react"
import { useSearchParams } from "next/navigation"
import AppLayout from "@/components/layout/AppLayout"
import { chatApi } from "@/lib/api"
import toast from "react-hot-toast"

interface ChatItem {
  chat_id: string
  match_id: string
  other_user: { id: string; name: string; photo?: string | null; last_active?: string }
  last_message?: { content: string; sender_id: string; created_at: string } | null
  unread_count: number
}

interface MessageItem {
  id: string
  sender_id: string
  content: string
  created_at: string
  read_at?: string | null
}

function errorMessage(err: any, fallback: string) {
  const detail = err?.response?.data?.detail
  if (Array.isArray(detail)) {
    const first = detail[0]
    if (typeof first === "string") return first
    if (first?.msg) return first.msg
    return fallback
  }
  if (typeof detail === "string") return detail
  if (detail?.msg) return detail.msg
  if (err?.message?.includes("Network Error")) return "Backend unreachable"
  return fallback
}

export default function MessagesPage() {
  const searchParams = useSearchParams()
  const initialChat = useMemo(() => searchParams.get("chat"), [searchParams])
  const [chats, setChats] = useState<ChatItem[]>([])
  const [selectedChatId, setSelectedChatId] = useState<string | null>(initialChat)
  const [messages, setMessages] = useState<MessageItem[]>([])
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [text, setText] = useState("")

  async function loadChats() {
    setLoading(true)
    try {
      const { data } = await chatApi.getChats()
      setChats(data.chats || [])
      if (!selectedChatId && data.chats?.length) {
        setSelectedChatId(data.chats[0].chat_id)
      }
    } catch (err: any) {
      toast.error(errorMessage(err, "Failed to load chats"))
    } finally {
      setLoading(false)
    }
  }

  async function loadMessages(chatId: string) {
    try {
      const { data } = await chatApi.getMessages(chatId, 1)
      setMessages(data.messages || [])
    } catch (err: any) {
      toast.error(errorMessage(err, "Failed to load messages"))
    }
  }

  async function sendMessage() {
    if (!selectedChatId || !text.trim()) return
    setSending(true)
    try {
      await chatApi.sendMessage(selectedChatId, text.trim())
      setText("")
      await loadMessages(selectedChatId)
    } catch (err: any) {
      toast.error(errorMessage(err, "Send failed"))
    } finally {
      setSending(false)
    }
  }

  useEffect(() => {
    loadChats()
  }, [])

  useEffect(() => {
    if (selectedChatId) loadMessages(selectedChatId)
  }, [selectedChatId])

  return (
    <AppLayout>
      <div className="p-8 grid md:grid-cols-[280px_1fr] gap-6">
        <div className="bg-white border border-[#e8ddd0] rounded-2xl p-4 h-fit">
          <div className="font-display text-xl text-[#1c1510] mb-3">Chats</div>
          {loading && <p className="text-xs text-[#8a7060]">Loading...</p>}
          {(!loading && chats.length === 0) && (
            <p className="text-xs text-[#8a7060]">No chats yet.</p>
          )}
          <div className="flex flex-col gap-2">
            {chats.map((c) => (
              <button
                key={c.chat_id}
                onClick={() => setSelectedChatId(c.chat_id)}
                className={`text-left p-3 rounded-xl border ${selectedChatId === c.chat_id ? "border-rose-300 bg-rose-50" : "border-[#e8ddd0]"}`}
              >
                <div className="text-sm font-medium text-[#1c1510]">{c.other_user.name}</div>
                <div className="text-xs text-[#8a7060] truncate">{c.last_message?.content || "No messages"}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white border border-[#e8ddd0] rounded-2xl p-4 min-h-[400px] flex flex-col">
          <div className="font-display text-xl text-[#1c1510] mb-3">Messages</div>
          <div className="flex-1 space-y-3 overflow-auto">
            {messages.map((m) => (
              <div key={m.id} className="text-sm text-[#4a3828]">
                <div className="text-xs text-[#8a7060]">{new Date(m.created_at).toLocaleString()}</div>
                <div>{m.content}</div>
              </div>
            ))}
            {messages.length === 0 && (
              <p className="text-xs text-[#8a7060]">No messages in this chat.</p>
            )}
          </div>
          <div className="mt-4 flex gap-2">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="flex-1 border border-[#e8ddd0] rounded-xl px-3 py-2 text-sm"
              placeholder="Type a message"
            />
            <button
              disabled={sending}
              onClick={sendMessage}
              className="px-4 py-2 rounded-xl bg-[#c94f6a] text-white text-sm"
            >
              Send
            </button>
          </div>
        </div>
      </div>
    </AppLayout>
  )
}
