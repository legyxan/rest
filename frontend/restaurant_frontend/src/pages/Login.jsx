import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { setToken, apiFetch } from '../api';
import { showToast } from '../components/toast';

export default function Login() {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const doLogin = async () => {
        if (!username || !password) {
            showToast('Введите логин и пароль', 'warning');
            return;
        }
        setLoading(true);
        try {
            const res = await apiFetch('/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });
            if (!res.ok) {
                if (res.status === 401) {
                    throw new Error('Неверный логин или пароль. Проверьте данные и попробуйте снова.');
                }
                if (res.status === 400) {
                    throw new Error('Проверьте заполнение полей логина и пароля.');
                }
                throw new Error(`Не удалось войти (ошибка ${res.status}). Попробуйте ещё раз.`);
            }
            const data = await res.json();
            setToken(data.token);
            showToast('Вход выполнен', 'success');
            navigate('/');
        } catch (e) {
            showToast(e.message || 'Не удалось выполнить вход. Проверьте соединение с сервером.', 'error');
        } finally { setLoading(false); }
    };

    return (
        <div className="auth-page">
            <div className="auth-card">
                <div className="auth-logo">R</div>
                <p>СИСТЕМА УПРАВЛЕНИЯ РЕСТОРАНОМ</p>
                <h1 style={{ color: '#bd7058', textAlign: 'center', marginTop: 0 }}>🍽️ Ресторан</h1>
                <input placeholder="Логин" value={username} onChange={e => setUsername(e.target.value)}
                    style={{ width: '100%', padding: 12, marginBottom: 12, border: '1px solid #ddd', borderRadius: 8, boxSizing: 'border-box' }} />
                <input placeholder="Пароль" type="password" value={password} onChange={e => setPassword(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && doLogin()}
                    style={{ width: '100%', padding: 12, marginBottom: 16, border: '1px solid #ddd', borderRadius: 8, boxSizing: 'border-box' }} />
                <button onClick={doLogin} disabled={loading}
                    style={{ width: '100%', padding: 12, background: '#bd7058', color: '#fff', border: 'none', borderRadius: 8, fontSize: 16, fontWeight: 'bold', cursor: 'pointer' }}>
                    {loading ? 'Вход...' : 'Войти'}
                </button>
                <p style={{ color: '#999', fontSize: 13, textAlign: 'center', marginTop: 20 }}>
                    Нет аккаунта? <Link to="/register" style={{ color: '#bd7058', fontWeight: 'bold' }}>Создать аккаунт</Link>
                </p>
                <p style={{ color: '#bbb', fontSize: 11, textAlign: 'center', marginTop: 10 }}>
                    Войдите с учётной записью сотрудника
                </p>
            </div>
        </div>
    );
}