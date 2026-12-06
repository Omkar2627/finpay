
import { getAuthenticatedUsername } from './auth.js'

const STORAGE_PREFIX = 'finpay_pending_operation'

function getStorageKey(operation) {

    const username = getAuthenticatedUsername()

    if (!username) {
        throw new Error(
            'Authentication is required.'
        )
    }

    return `${STORAGE_PREFIX}:${username}:${operation}`
}


export function getPendingOperation(operation) {

    const storageKey = getStorageKey(operation)

    const storedValue = sessionStorage.getItem(storageKey)

    if (!storedValue) {
        return null
    }

    const pending = JSON.parse(storedValue)

    if (
        !pending ||
        typeof pending.idempotencyKey !== 'string' ||
        typeof pending.payload !== 'string'
    ) {
        throw new Error(
            'Pending operation data is invalid.'
        )
    }

    return pending
}


export function prepareOperation(operation, payload) {

    const storageKey = getStorageKey(operation)

    const serializedPayload = JSON.stringify(payload)

    const existingOperation = getPendingOperation(operation)

    // Reuse the existing key only for the same request.

    if (existingOperation) {

        if (existingOperation.payload !== serializedPayload) {

            throw new Error(
                'A previous operation is unresolved. ' +
                'Retry the original request before starting another.'
            )
        }

        return {
            ...existingOperation,
            storageKey
        }
    }

    // Generate a key for a new financial operation.

    const pendingOperation = {
        idempotencyKey: crypto.randomUUID(),
        payload: serializedPayload,
        createdAt: new Date().toISOString()
    }

    // Persist before sending the API request.

    sessionStorage.setItem(
        storageKey,
        JSON.stringify(pendingOperation)
    )

    return {
        ...pendingOperation,
        storageKey
    }
}


export function completeOperation(operationRecord) {

    const storedValue = sessionStorage.getItem(
        operationRecord.storageKey
    )

    if (!storedValue) {
        return
    }

    const pending = JSON.parse(storedValue)

    if (
        pending.idempotencyKey ===
        operationRecord.idempotencyKey
    ) {
        sessionStorage.removeItem(
            operationRecord.storageKey
        )
    }
}
