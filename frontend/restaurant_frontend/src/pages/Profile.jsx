import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch, clearToken } from '../api';
import { showToast } from '../components/toast';

const emptyForm = { full_name: '', username: '', phone: '', email: '', current_password: '', new_password: '', repeat_password: '' };

export default function Profile() {
    const [form, setForm] = useState(emptyForm);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        let active = true;
        (async () => {
            try {
                const response = await apiFetch('/profile');
                const data = await response.json().catch(() => ({}));
                if (!response.ok) throw new Error(data.error || 'Не удалось загрузить профиль');
                if (active) setForm({ ...emptyForm, ...data });
            } catch (e) { if (active) setError(e.message); }
            finally { if (active) setLoading(false); }
        })();
        return () => { active = false; };
    }, []);

    const change = (e) => setForm(current => ({ ...current, [e.target.name]: e.target.value }));

    const submit = async (e) => {
        e.preventDefault();
        setError('');
        if (form.new_password && form.new_password !== form.repeat_password) {
            showToast('Новые пароли не совпадают', 'warning'); return;
        }
        setSaving(true);
        try {
            const response = await apiFetch('/profile', {
                method: 'PUT',
                body: JSON.stringify({
                    full_name: form.full_name.trim(), username: form.username.trim(),
                    phone: form.phone.trim(), email: form.email.trim(),
                    current_password: form.current_password, new_password: form.new_password
                })
            });
            const data = await response.json().catch(() => ({}));
            if (!response.ok) throw new Error(data.error || 'Не удалось сохранить изменения');
            if (data.username_changed) {
                showToast('Логин изменён. Войдите снова с новым логином.', 'success');
                clearToken();
                window.location.assign('/login');
                return;
            }
            setForm(current => ({ ...current, current_password: '', new_password: '', repeat_password: '' }));
            showToast('Личные данные сохранены', 'success');
        } catch (e) { setError(e.message); showToast(e.message, 'error'); }
        finally { setSaving(false); }
    };

    const field = (label, name, type = 'text', required = false) => (
        <label style={{ display: 'grid', gap: 6, color: 'var(--text, inherit)' }}>
            <span>{label}</span>
            <input name={name} type={type} value={form[name]} onChange={change} required={required}
                autoComplete={type === 'password' ? 'new-password' : 'off'}
                style={{ padding: 12, border: '1px solid var(--border, #ccd5d1)', borderRadius: 8, width: '100%', boxSizing: 'border-box' }} />
        </label>
    );

    if (loading) return <p>Загрузка личного кабинета…</p>;
    return <div className="profile-page">
        <div className="page-heading">
            <h2>Личный кабинет</h2>
            <p>Просматривайте и изменяйте личные данные и пароль</p>
        </div>
        {error && <div role="alert" style={{ padding: 12, background: '#ffebee', color: '#a52828', borderRadius: 8, marginTop: 16 }}>{error}</div>}
        <form onSubmit={submit} style={{ background: 'var(--card-bg, #fff)', borderRadius: 14, padding: 24, marginTop: 18, maxWidth: 760, display: 'grid', gap: 18 }}>
            <h3 style={{ margin: 0 }}>Личные данные</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 14 }}>
                {field('ФИО', 'full_name', 'text', true)}
                {field('Логин', 'username', 'text', true)}
                {field('Телефон', 'phone', 'tel')}
                {field('Электронная почта', 'email', 'email')}
            </div>
            <hr style={{ width: '100%', border: 0, borderTop: '1px solid var(--border, #e1e7e3)' }} />
            <h3 style={{ margin: 0 }}>Смена пароля</h3>
            <p style={{ margin: 0, color: 'var(--muted, #718078)' }}>Оставьте поля пустыми, если не хотите менять пароль. Новый пароль — минимум 6 символов.</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: 14 }}>
                {field('Текущий пароль', 'current_password', 'password')}
                {field('Новый пароль', 'new_password', 'password')}
                {field('Повторите новый пароль', 'repeat_password', 'password')}
            </div>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
                <button type="submit" disabled={saving} style={{ padding: '12px 20px', border: 0, borderRadius: 8, background: '#bd7058', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>
                    {saving ? 'Сохраняем…' : 'Сохранить изменения'}
                </button>
                <Link to="/bookings">Мои бронирования</Link>
                <Link to="/orders">Мои заказы</Link>
            </div>
        </form>
    </div>;
}
