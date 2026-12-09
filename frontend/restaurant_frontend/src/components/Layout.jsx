import { NavLink, Outlet } from 'react-router-dom';

export default function Layout() {
    const handleLogout = () => {
        localStorage.removeItem('token');
        window.location.href = '/login';
    };

    return (
        <div style={{ display: 'flex', width: '100vw', minHeight: '100vh' }}>
            {/* Боковая панель */}
            <aside style={{
                width: '260px',
                minWidth: '260px', /* Фиксируем ширину */
                background: '#1a202c',
                color: 'white',
                display: 'flex',
                flexDirection: 'column',
                borderRight: '1px solid #2d3748'
            }}>
                <div style={{ padding: '30px 20px', borderBottom: '1px solid #2d3748' }}>
                    <h2 style={{ margin: 0, color: '#e65100', display: 'flex', alignItems: 'center', gap: '10px' }}>
                        🍽️ Ресторан
                    </h2>
                </div>

                <nav style={{ display: 'flex', flexDirection: 'column', gap: '5px', padding: '20px 10px', flex: 1 }}>
                    <nav style={{ display: 'flex', flexDirection: 'column', gap: '5px', padding: '20px 10px', flex: 1, overflowY: 'auto' }}>
                        <NavLink to="/orders" className="nav-link">📋 Заказы</NavLink>
                        <NavLink to="/cart" className="nav-link">🛒 Корзина</NavLink>
                        <NavLink to="/menu" className="nav-link">🍔 Меню</NavLink>
                        <div style={{ margin: '10px 0', borderTop: '1px solid #2d3748' }}></div>
                        <NavLink to="/clients" className="nav-link">👥 Клиенты</NavLink>
                        <NavLink to="/bookings" className="nav-link">📅 Брони</NavLink>
                        <NavLink to="/warehouse" className="nav-link">📦 Склад</NavLink>
                        <NavLink to="/deliveries" className="nav-link">🚚 Поставки</NavLink>
                        <NavLink to="/suppliers" className="nav-link">🏭 Поставщики</NavLink>
                    </nav>
                </nav>

                <div style={{ padding: '20px' }}>
                    <button onClick={handleLogout} className="btn-logout" style={{ width: '100%' }}>
                        Выйти
                    </button>
                </div>
            </aside>

            {/* Основная область контента */}
            <main style={{ flex: 1, padding: '40px', backgroundColor: '#f5f7fa', overflowY: 'auto' }}>
                <Outlet />
            </main>
        </div>
    );
}