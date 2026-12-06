
import axios from 'axios'

export function getApiErrorMessage(
    error,
    fallback = 'Something went wrong.'
) {

    if (!axios.isAxiosError(error)) {
        if (import.meta.env.DEV && error instanceof Error) {
            return error.message
        }

        return fallback
    }

    if (!error.response) {
        return 'Could not connect to FinPay server.'
    }

    const { status, data } = error.response

    if (status >= 500) {
        return 'FinPay server is temporarily unavailable.'
    }

    if (typeof data === 'string' && data.trim()) {
        return data
    }

    if (typeof data?.message === 'string') {
        return data.message
    }

    if (status === 401) {
        return 'Authentication failed or session expired.'
    }

    if (status === 403) {
        return 'You do not have permission for this operation.'
    }

    return fallback
}
