import axios from 'axios'
import { getAuthToken } from '@/lib/authToken'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: { 'Content-Type': 'application/json' },
  timeout: 12000,
})

// Attach a fresh Clerk session token (short-lived, auto-refreshed by Clerk).
api.interceptors.request.use(async (config) => {
  const token = await getAuthToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export default api
