import axios from "axios"

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"

export const api = axios.create({
  baseURL: API_BASE,
  headers: { "Content-Type": "application/json" },
})

// Attach access token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("access_token")
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Auto-refresh on 401
api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const original = err.config
    if (err.response?.status === 401 && !original._retry) {
      original._retry = true
      const refresh = localStorage.getItem("refresh_token")
      if (refresh) {
        try {
          const { data } = await axios.post(`${API_BASE}/api/auth/refresh`, {
            refresh_token: refresh,
          })
          localStorage.setItem("access_token", data.access_token)
          localStorage.setItem("refresh_token", data.refresh_token)
          original.headers.Authorization = `Bearer ${data.access_token}`
          return api(original)
        } catch {
          localStorage.clear()
          window.location.href = "/auth/login"
        }
      }
    }
    return Promise.reject(err)
  }
)

// ── Auth ──────────────────────────────────────────────────────────────────────
export const authApi = {
  signup: (data: { email: string; password: string; birth_date: string }) =>
    api.post("/api/auth/signup", data),

  login: async (email: string, password: string) => {
    const { data } = await api.post("/api/auth/login", { email, password })
    localStorage.setItem("access_token", data.access_token)
    localStorage.setItem("refresh_token", data.refresh_token)
    return data
  },

  logout: () => {
    localStorage.removeItem("access_token")
    localStorage.removeItem("refresh_token")
    window.location.href = "/"
  },

  verifyEmail: (token: string) => api.post("/api/auth/verify-email", { token }),
  deleteAccount: () => api.delete("/api/auth/account"),
}

// ── Profiles ──────────────────────────────────────────────────────────────────
export const profileApi = {
  getMe: () => api.get("/api/profiles/me"),
  create: (data: any) => api.post("/api/profiles", data),
  update: (data: any) => api.patch("/api/profiles/me", data),
  getById: (id: string) => api.get(`/api/profiles/${id}`),
  uploadPhoto: (file: File) => {
    const form = new FormData()
    form.append("file", file)
    return api.post("/api/profiles/me/photos", form, {
      headers: { "Content-Type": "multipart/form-data" },
    })
  },
  deletePhoto: (index: number) => api.delete(`/api/profiles/me/photos/${index}`),
}

// ── Discovery & Matching ──────────────────────────────────────────────────────
export const matchApi = {
  getDiscovery: (page = 1) => api.get(`/api/discovery?page=${page}`),
  like: (receiver_id: string, is_super = false) =>
    api.post("/api/likes", { receiver_id, is_super }),
  getMatches: (page = 1) => api.get(`/api/matches?page=${page}`),
  block: (user_id: string) => api.post(`/api/block/${user_id}`),
}

// ── Chat ──────────────────────────────────────────────────────────────────────
export const chatApi = {
  getChats: () => api.get("/api/chats"),
  getMessages: (chatId: string, page = 1) =>
    api.get(`/api/chats/${chatId}/messages?page=${page}`),
  sendMessage: (chatId: string, content: string) =>
    api.post(`/api/chats/${chatId}/messages`, { content }),
  markRead: (chatId: string, messageId: string) =>
    api.post(`/api/chats/${chatId}/messages/${messageId}/read`),
}

// ── Reports ───────────────────────────────────────────────────────────────────
export const reportApi = {
  report: (reported_id: string, reason: string, details?: string) =>
    api.post("/api/reports", { reported_id, reason, details }),
}

// ── Admin ─────────────────────────────────────────────────────────────────────
export const adminApi = {
  getStats: () => api.get("/api/admin/stats"),
  getReports: (status = "pending", page = 1) =>
    api.get(`/api/admin/reports?status=${status}&page=${page}`),
  reviewReport: (id: string, status: string) =>
    api.patch(`/api/admin/reports/${id}?new_status=${status}`),
  getUsers: (page = 1, search?: string) =>
    api.get(`/api/admin/users?page=${page}${search ? `&search=${search}` : ""}`),
  banUser: (id: string, reason: string) =>
    api.post(`/api/admin/users/${id}/ban`, { reason }),
  unbanUser: (id: string) => api.post(`/api/admin/users/${id}/unban`),
}
