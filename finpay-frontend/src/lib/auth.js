
import { jwtDecode } from 'jwt-decode'

const TOKEN_KEY = 'finpay_auth_token'
const ROLE_KEY = 'finpay_user_role'

export function getAuthToken() {
    return sessionStorage.getItem(TOKEN_KEY)
}

export function setAuthToken(token) {
    sessionStorage.setItem(TOKEN_KEY, token)
}

export function normalizeRole(role) {
    if (typeof role !== 'string') {
        return null
    }

    const normalized = role.replace(/^ROLE_/, '')

    return ['ADMIN', 'USER'].includes(normalized)
        ? normalized
        : null
}

export function getUserRole() {
    return normalizeRole(
        sessionStorage.getItem(ROLE_KEY)
    )
}

export function setUserRole(role) {
    const normalized = normalizeRole(role)

    if (!normalized) {
        throw new Error('Invalid user role.')
    }

    sessionStorage.setItem(ROLE_KEY, normalized)
}

export function clearAuthToken() {
    sessionStorage.removeItem(TOKEN_KEY)
    sessionStorage.removeItem(ROLE_KEY)
}

export function isTokenExpired(token) {
    if (!token) return true

    try {
        const decoded = jwtDecode(token)

        if (typeof decoded.exp !== 'number') {
            return true
        }

        return decoded.exp * 1000 <= Date.now()

    } catch {
        return true
    }
}

export function isAuthenticated() {
    const token = getAuthToken()

    return Boolean(
        token &&
        !isTokenExpired(token) &&
        getUserRole()
    )
}

export function isAdmin() {
    return isAuthenticated() &&
        getUserRole() === 'ADMIN'
}

export function isUser() {
    return isAuthenticated() &&
        getUserRole() === 'USER'
}
export function getAuthenticatedUsername() {

    const token = getAuthToken()

    if (!token || isTokenExpired(token)) {
        return null
    }

    try {
        const decoded = jwtDecode(token)

        return typeof decoded.sub === 'string'
            ? decoded.sub
            : null

    } catch {
        return null
    }
}