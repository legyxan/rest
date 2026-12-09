import { getToken } from './api';

export const STAFF_ROLES = new Set(['admin', 'manager', 'waiter', 'chef', 'cashier']);

export function getRole() {
    const token = getToken();
    if (!token) return null;
    try {
        const payloadPart = token.split('.')[1];
        if (!payloadPart) return null;
        const base64 = payloadPart.replace(/-/g, '+').replace(/_/g, '/');
        const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
        const bytes = Uint8Array.from(atob(padded), c => c.charCodeAt(0));
        return JSON.parse(new TextDecoder().decode(bytes)).role || null;
    } catch {
        return null;
    }
}

export function isStaffRole(role = getRole()) {
    return STAFF_ROLES.has(role);
}

export function isKnownRole(role = getRole()) {
    return role === 'user' || isStaffRole(role);
}
