import axios from 'axios'

export const api = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL ?? 'http://localhost:8000'}${import.meta.env.VITE_API_PREFIX ?? '/api/v1'}`,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
})
