import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { showToast } from '../components/toast';
import { apiFetch } from '../api';

export default function Register() {
    const [form, setForm] = useState({ full_name: '', phone: '', email: '', username: '', password: '' });
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const submit = async () => {
        if (!form.full_name.trim() || !form.phone.trim() || !form.email.trim() || !form.username.trim() || !form.password) {
            showToast('Заполните все поля', 'warning'); return;
        }
        setLoading(true);
        try {
            const res = await apiFetch('/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(form)
            });
            const data = await res.json().catch(() => ({}));
            if (res.ok) {
                showToast('Регистрация успешна! Теперь войдите', 'success');
                setTimeout(() => navigate('/login'), 800);
            } else {
                showToast(data.error || `Ошибка ${res.status}`, 'error');
            }
        } catch {
            showToast('Сервер не отвечает. Запущен ли MyBackend.exe?', 'error');
        } finally { setLoading(false); }
    };

    return (
        <div className="auth-page">
            <div className="auth-card">
                <div className="auth-logo">R</div>
                <h1>Создать аккаунт</h1>
                <p>Регистрация нового клиента системы</p>
                <input placeholder="ФИО" value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })}
                    style={{ width: '100%', padding: 12, marginBottom: 12, border: '1px solid #ddd', borderRadius: 8, boxSizing: 'border-box' }} />
                <input placeholder="Телефон" type="tel" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })}
                    style={{ width: '100%', padding: 12, marginBottom: 12, border: '1px solid #ddd', borderRadius: 8, boxSizing: 'border-box' }} />
                <input placeholder="Электронная почта" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })}
                    style={{ width: '100%', padding: 12, marginBottom: 12, border: '1px solid #ddd', borderRadius: 8, boxSizing: 'border-box' }} />
                <input placeholder="Логин" value={form.username} onChange={e => setForm({ ...form, username: e.target.value })}
                    style={{ width: '100%', padding: 12, marginBottom: 12, border: '1px solid #ddd', borderRadius: 8, boxSizing: 'border-box' }} />
                <input placeholder="Пароль" type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })}
                    onKeyDown={e => e.key === 'Enter' && submit()}
                    style={{ width: '100%', padding: 12, marginBottom: 16, border: '1px solid #ddd', borderRadius: 8, boxSizing: 'border-box' }} />
                <button onClick={submit} disabled={loading}
                    style={{ width: '100%', padding: 12, background: '#bd7058', color: '#fff', border: 'none', borderRadius: 8, fontSize: 16, fontWeight: 'bold', cursor: 'pointer' }}>
                    {loading ? 'Регистрация...' : 'Создать аккаунт'}
                </button>
                <p style={{ color: '#999', fontSize: 13, textAlign: 'center', marginTop: 20 }}>
                    Уже есть аккаунт? <Link to="/login" style={{ color: '#bd7058' }}>Войти</Link>
                </p>
            </div>
        </div>
    );
}