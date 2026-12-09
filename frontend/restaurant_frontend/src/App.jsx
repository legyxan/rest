import { BrowserRouter, Routes, Route, Link, Navigate, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { getToken, clearToken } from './api';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Menu from './pages/Menu';
import Orders from './pages/Orders';
import Bookings from './pages/Bookings';
import Clients from './pages/Clients';
import Suppliers from './pages/Suppliers';
import Cart from './pages/Cart';
import Deliveries from './pages/Deliveries';
import Profile from './pages/Profile';
import Warehouse from './pages/Warehouse';
import { ToastContainer } from './components/Toast.jsx';

function getPayload() {
    try {
        const token = getToken();
        if (!token) return {};
        const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
        return JSON.parse(decodeURIComponent(Array.from(atob(part), c => '%' + c.charCodeAt(0).toString(16).padStart(2, '0')).join('')));
    } catch { return {}; }
}

function getRole() { return String(getPayload().role || '').trim().toLowerCase(); }
function isCustomerRole(role) { return ['user', 'client', 'customer'].includes(String(role || '').toLowerCase()); }

function PrivateRoute({ children }) {
    return getToken() ? children : <Navigate to="/login" replace />;
}

function AdminRoute({ children }) {
    return getRole() && !isCustomerRole(getRole())
        ? children
        : <Navigate to="/menu" replace />;
}

const adminNav = [
    { path: '/', label: 'Обзор', icon: '▦' },
    { path: '/menu', label: 'Меню', icon: '◈' },
    { path: '/orders', label: 'Заказы', icon: '▤' },
    { path: '/bookings', label: 'Бронирования', icon: '▣' },
    { path: '/clients', label: 'Клиенты', icon: '♙' },
    { path: '/warehouse', label: 'Склад', icon: '▧' },
    { path: '/deliveries', label: 'Поставки', icon: '⇢' },
    { path: '/suppliers', label: 'Поставщики', icon: '◇' },
];
const userNav = [
    { path: '/menu', label: 'Меню', icon: '◈' },
    { path: '/cart', label: 'Корзина', icon: '▣' },
    { path: '/orders', label: 'Мои заказы', icon: '▤' },
    { path: '/bookings', label: 'Бронирование', icon: '▣' },
    { path: '/profile', label: 'Личный кабинет', icon: '♙' },
];

function Layout({ children }) {
    const location = useLocation();
    const role = getRole();
    const isUser = isCustomerRole(role);
    const payload = getPayload();
    const displayName = payload.full_name || payload.username || (isUser ? 'Покупатель' : 'Сотрудник');
    const nav = isUser ? userNav : adminNav;
    const current = nav.find(item => item.path === location.pathname);
    const [dark, setDark] = useState(() => localStorage.getItem('resto-theme') === 'dark');

    useEffect(() => {
        document.documentElement.dataset.theme = dark ? 'dark' : 'light';
        localStorage.setItem('resto-theme', dark ? 'dark' : 'light');
    }, [dark]);

    return <div className="app-shell">
        <aside className="sidebar">
            <Link to={isUser ? '/menu' : '/'} className="brand">
                <span className="brand-mark">R</span>
                <span><b>Resto</b><small>{isUser ? 'ЛИЧНЫЙ КАБИНЕТ' : 'ПАНЕЛЬ УПРАВЛЕНИЯ'}</small></span>
            </Link>
            <div className="nav-caption">РАБОЧЕЕ ПРОСТРАНСТВО</div>
            <nav className="side-nav">
                {nav.map(item => <Link key={item.path} to={item.path}
                    className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}>
                    <span className="nav-icon">{item.icon}</span>{item.label}
                </Link>)}
            </nav>
            <div className="sidebar-bottom">
                <div className="profile">
                    <span className="avatar">{String(displayName).charAt(0).toUpperCase()}</span>
                    <span><b>{displayName}</b>
                    <small>{isUser ? 'Личный кабинет' : 'Панель управления'}</small></span>
                </div>
                <button className="logout" onClick={() => { clearToken(); window.location.assign('/login'); }}>↗ Выйти</button>
            </div>
        </aside>
        <main className="main-area">
            <header className="topbar">
                <div>
                    <div className="breadcrumb">Resto <span>/</span> {current?.label || 'Рабочая область'}</div>
                    <h1>{current?.label || 'Рабочая область'}</h1>
                </div>
                <div className="topbar-actions">
                    <button className="theme-toggle" type="button" onClick={() => setDark(value => !value)}
                        aria-label={dark ? 'Включить светлую тему' : 'Включить тёмную тему'}>
                        {dark ? '☀ Светлая тема' : '☾ Тёмная тема'}
                    </button>
                    <div className="topbar-right"><span className="online-dot"/> Система активна</div>
                </div>
            </header>
            <section className="page-content">{children}</section>
            <footer className="footer">Resto Management <span>•</span> Система управления рестораном</footer>
        </main>
    </div>;
}

function ProtectedLayout({ children }) {
    return <PrivateRoute><Layout>{children}</Layout></PrivateRoute>;
}

export default function App() {
    const role = getRole();
    const home = isCustomerRole(role) ? '/menu' : '/';
    return <BrowserRouter>
        <ToastContainer />
        <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/" element={<ProtectedLayout><AdminRoute><Dashboard /></AdminRoute></ProtectedLayout>} />
            <Route path="/menu" element={<ProtectedLayout><Menu /></ProtectedLayout>} />
            <Route path="/cart" element={<ProtectedLayout><Cart /></ProtectedLayout>} />
            <Route path="/profile" element={<ProtectedLayout><Profile /></ProtectedLayout>} />
            <Route path="/orders" element={<ProtectedLayout><Orders /></ProtectedLayout>} />
            <Route path="/bookings" element={<ProtectedLayout><Bookings /></ProtectedLayout>} />
            <Route path="/clients" element={<ProtectedLayout><AdminRoute><Clients /></AdminRoute></ProtectedLayout>} />
            <Route path="/suppliers" element={<ProtectedLayout><AdminRoute><Suppliers /></AdminRoute></ProtectedLayout>} />
            <Route path="/deliveries" element={<ProtectedLayout><AdminRoute><Deliveries /></AdminRoute></ProtectedLayout>} />
            <Route path="/warehouse" element={<ProtectedLayout><AdminRoute><Warehouse /></AdminRoute></ProtectedLayout>} />
            <Route path="*" element={<Navigate to={home} replace />} />
        </Routes>
    </BrowserRouter>;
}
