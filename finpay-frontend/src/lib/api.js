
import axios from 'axios'
import {
  getAuthToken,
  clearAuthToken
} from './auth.js'

export const api = axios.create({

    baseURL: import.meta.env.VITE_API_BASE_URL || '',

    headers: {
        'Content-Type': 'application/json',
    },

    timeout: 10000,
})

function isPublicAuthRequest(config) {
  return [
    '/api/auth/login',
    '/api/auth/register'
  ].includes(config?.url)
}

// Request interceptor
api.interceptors.request.use((config) => {

  const token = getAuthToken()

  if (token && !isPublicAuthRequest(config)) {
    config.headers.Authorization = `Bearer ${token}`
  }

  return config
})

// Response interceptor
api.interceptors.response.use(
  (response) => response,

  (error) => {

    const status = error.response?.status

    if (
      status === 401 &&
      !isPublicAuthRequest(error.config)
    ) {
      clearAuthToken()

      if (window.location.pathname !== '/login') {
        window.location.replace('/login')
      }
    }

    if (status === 403) {
      console.error('Access denied')
    }

    return Promise.reject(error)
  }
)
