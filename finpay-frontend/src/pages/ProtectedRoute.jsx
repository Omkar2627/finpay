
import { Navigate } from 'react-router-dom'

import {
    isAuthenticated,
    getUserRole
} from '../lib/auth.js'

function ProtectedRoute({ children, allowedRoles }) {

    if (!isAuthenticated()) {

        return (
            <Navigate
                to="/login"
                replace
                state={{
                    message: 'Please sign in to continue.'
                }}
            />
        )
    }

    const role = getUserRole()

    if (
        allowedRoles &&
        !allowedRoles.includes(role)
    ) {

        return (
            <Navigate
                to="/unauthorized"
                replace
            />
        )
    }

    return children
}

export default ProtectedRoute
