const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5555').replace(/\/$/, '');

export const getToken = () => localStorage.getItem('token');
export const setToken = (token) => localStorage.setItem('token', token);
export const clearToken = () => localStorage.removeItem('token');

export async function apiFetch(endpoint, options = {}) {
    const headers = new Headers(options.headers || {});
    const method = (options.method || 'GET').toUpperCase();

    if (options.body && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
    }

    // Авторизация нужна и GET-запросам: заказы и бронирования возвращаются
    // только владельцу аккаунта либо сотруднику с соответствующей ролью.
    const token = getToken();
    if (token && options.auth !== false) {
        headers.set('Authorization', `Bearer ${token}`);
    }

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), options.timeout ?? 15000);
    const { auth, timeout, signal, ...fetchOptions } = options;

    try {
        return await fetch(
            `${API_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`,
            { ...fetchOptions, method, headers, signal: controller.signal }
        );
    } catch (error) {
        if (error.name === 'AbortError') {
            throw new Error(`Сервер не ответил за 15 секунд (${API_URL}). Проверьте backend и подключение к MySQL.`);
        }
        throw new Error('Не удалось связаться с сервером. Проверьте, запущен ли backend на ' + API_URL);
    } finally {
        window.clearTimeout(timeoutId);
    }
}

export async function apiJson(endpoint, options) {
    const response = await apiFetch(endpoint, options);
    const data = await response.json().catch(() => null);
    if (!response.ok) {
        if (response.status === 401 && getToken()) {
            clearToken();
            if (window.location.pathname !== '/login') window.location.assign('/login');
        }
        throw new Error(data?.error || data?.message || `Ошибка сервера (${response.status})`);
    }
    return data;
}
