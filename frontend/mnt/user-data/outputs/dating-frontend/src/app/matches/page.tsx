"use client"
import { useEffect, useState, useRef } from "react"
import AppLayout from "@/components/layout/AppLayout"
import { chatApi, matchApi } from "@/lib/api"
import toast from "react-hot-toast"
import { Send, Heart, ChevronLeft } from "lucide-react"
import { formatDistanceToNow } from "date-fns"
import clsx from "clsx"

type Match = { match_id: string; chat_id: string; user: any; matched_at: string }
type Message = { id: string; sender_id: string; content: string; read_at: string | null; created_at: string }
type Chat = { chat_id: string; other_user: any; last_message: any; unread_count: number }

export default function MatchesPage() {
  const [matches, setMatches] = useState<Match[]>([])
  const [chats, setChats] = useState<Chat[]>([])
  const [activeChat, setActiveChat] = useState<string | null>(null)
  const [activeChatUser, setActiveChatUser] = useState<any>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [text, setText] = useState("")
  const [sending, setSending] = useState(false)
  const [view, setView] = useState<"matches" | "messages">("matches")
  const [myId, setMyId] = useState<string>("")
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    loadMatches()
    loadChats()
    // Get current user id from token
    const token = localStorage.getItem("access_token")
    if (token) {
      try {
        const payload = JSON.parse(atob(token.split(".")[1]))
        setMyId(payload.sub)
      } catch {}
    }
  }, [])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  async function loadMatches() {
    try {
      const { data } = await matchApi.getMatches()
      setMatches(data.items)
    } catch {}
  }

  async function loadChats() {
    try {
      const { data } = await chatApi.getChats()
      setChats(data.chats)
    } catch {}
  }

  async function openChat(chatId: string, user: any) {
    setActiveChat(chatId)
    setActiveChatUser(user)
    try {
      const { data } = await chatApi.getMessages(chatId)
      setMessages(data.messages)
    } catch { toast.error("Couldn't load messages") }
  }

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault()
    if (!text.trim() || !activeChat) return
    setSending(true)
    const optimistic: Message = {
      id: Math.random().toString(),
      sender_id: myId,
      content: text.trim(),
      read_at: null,
      created_at: new Date().toISOString(),
    }
    setMessages(m => [...m, optimistic])
    setText("")
    try {
      await chatApi.sendMessage(activeChat, optimistic.content)
      loadChats()
    } catch { toast.error("Failed to send") }
    finally { setSending(false) }
  }

  return (
    <AppLayout>
      <div className="flex-1 flex h-screen overflow-hidden">

        {/* ── LEFT: Matches + Chat list ── */}
        <div className={clsx(
          "w-full md:w-80 border-r border-[#e8ddd0] flex flex-col bg-white",
          activeChat && "hidden md:flex"
        )}>
          {/* Tabs */}
          <div className="flex border-b border-[#e8ddd0]">
            {(["matches", "messages"] as const).map(tab => (
              <button key={tab} onClick={() => setView(tab)}
                className={clsx(
                  "flex-1 py-4 text-sm font-medium capitalize transition-colors",
                  view === tab ? "text-rose-500 border-b-2 border-rose-500" : "text-[#8a7060]"
                )}>
                {tab}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto">
            {view === "matches" ? (
              <div className="p-4">
                <p className="text-xs text-[#8a7060] font-mono mb-4 uppercase tracking-widest">New matches</p>
                {matches.length === 0 ? (
                  <div className="text-center py-12">
                    <Heart size={32} className="mx-auto text-rose-200 mb-3" />
                    <p className="text-sm text-[#8a7060]">No matches yet — keep discovering!</p>
                  </div>
                ) : (
                  <div className="flex gap-3 flex-wrap">
                    {matches.map(m => (
                      <button key={m.match_id}
                        onClick={() => { setView("messages"); if (m.chat_id) openChat(m.chat_id, m.user) }}
                        className="flex flex-col items-center gap-1.5 group">
                        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-rose-200 to-amber-200 overflow-hidden border-2 border-white shadow-md group-hover:scale-105 transition-transform">
                          {m.user.photo && <img src={m.user.photo} alt={m.user.name} className="w-full h-full object-cover" />}
                        </div>
                        <span className="text-xs text-[#4a3828] font-medium">{m.user.name}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div>
                {chats.length === 0 ? (
                  <div className="text-center py-12 px-4">
                    <p className="text-sm text-[#8a7060]">No conversations yet. Match with someone to start chatting!</p>
                  </div>
                ) : chats.map(c => (
                  <button key={c.chat_id} onClick={() => openChat(c.chat_id, c.other_user)}
                    className={clsx(
                      "w-full flex items-center gap-3 px-4 py-3.5 hover:bg-[#fdfaf6] transition-colors border-b border-[#f5ede4] text-left",
                      activeChat === c.chat_id && "bg-rose-50"
                    )}>
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-rose-200 to-amber-100 flex-shrink-0 overflow-hidden">
                      {c.other_user.photo && <img src={c.other_user.photo} className="w-full h-full object-cover" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-[#1c1510]">{c.other_user.name}</span>
                        {c.last_message && (
                          <span className="text-xs text-[#c4b0a0]">
                            {formatDistanceToNow(new Date(c.last_message.created_at), { addSuffix: false })}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <p className="text-xs text-[#8a7060] truncate flex-1">
                          {c.last_message?.content || "Say hello 👋"}
                        </p>
                        {c.unread_count > 0 && (
                          <span className="w-5 h-5 rounded-full bg-rose-500 text-white text-xs flex items-center justify-center font-bold flex-shrink-0">
                            {c.unread_count}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ── RIGHT: Chat window ── */}
        {activeChat ? (
          <div className="flex-1 flex flex-col">
            {/* Chat header */}
            <div className="px-5 py-4 border-b border-[#e8ddd0] bg-white flex items-center gap-3">
              <button className="md:hidden text-[#8a7060]" onClick={() => setActiveChat(null)}>
                <ChevronLeft size={22} />
              </button>
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-rose-200 to-amber-100 overflow-hidden">
                {activeChatUser?.photo && <img src={activeChatUser.photo} className="w-full h-full object-cover" />}
              </div>
              <div>
                <div className="font-semibold text-[#1c1510] text-sm">{activeChatUser?.name}</div>
                <div className="text-xs text-[#8a7060]">Matched today</div>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-3 bg-[#fdfaf6]">
              {messages.map(msg => {
                const isMe = msg.sender_id === myId
                return (
                  <div key={msg.id} className={clsx("flex", isMe ? "justify-end" : "justify-start")}>
                    <div className={clsx(
                      "max-w-xs px-4 py-2.5 rounded-2xl text-sm leading-relaxed",
                      isMe
                        ? "bg-rose-500 text-white rounded-br-sm"
                        : "bg-white border border-[#e8ddd0] text-[#1c1510] rounded-bl-sm shadow-sm"
                    )}>
                      {msg.content}
                      <div className={clsx("text-xs mt-1", isMe ? "text-rose-200" : "text-[#c4b0a0]")}>
                        {formatDistanceToNow(new Date(msg.created_at), { addSuffix: true })}
                      </div>
                    </div>
                  </div>
                )
              })}
              <div ref={bottomRef} />
            </div>

            {/* Input */}
            <form onSubmit={sendMessage} className="p-4 bg-white border-t border-[#e8ddd0] flex gap-3">
              <input
                value={text} onChange={e => setText(e.target.value)}
                placeholder="Write a message…"
                className="flex-1 px-4 py-3 rounded-full border border-[#e8ddd0] text-sm focus:outline-none focus:border-rose-300 bg-[#fdfaf6]"
              />
              <button type="submit" disabled={!text.trim() || sending}
                className="w-11 h-11 rounded-full bg-rose-500 text-white flex items-center justify-center hover:bg-rose-600 transition-colors disabled:opacity-50">
                <Send size={16} />
              </button>
            </form>
          </div>
        ) : (
          <div className="hidden md:flex flex-1 items-center justify-center text-center p-8">
            <div>
              <Heart size={40} className="mx-auto text-rose-200 mb-4" fill="currentColor" />
              <p className="font-display text-xl text-[#1c1510]">Select a conversation</p>
              <p className="text-sm text-[#8a7060] mt-1">Choose from your matches to start chatting</p>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  )
}
