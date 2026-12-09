import { useState, useEffect, useCallback } from 'react';
import { apiFetch } from '../api';
import { showToast } from '../components/toast';
import { getRole, isStaffRole } from '../auth';

function DishImage({ url, name }) {
    const [failed, setFailed] = useState(!url || !url.startsWith('http'));
    if (failed) {
        return <div style={{ height: 160, background: 'linear-gradient(135deg, #f5f5f5 0%, #e0e0e0 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#999', fontSize: 48 }}>🍽️</div>;
    }
    return <img src={url} alt={name} loading="lazy"
        onError={() => setFailed(true)}
        style={{ width: '100%', height: 160, objectFit: 'cover', display: 'block' }} />;
}

export default function Menu() {
    const [dishes, setDishes] = useState([]);
    const [search, setSearch] = useState('');
    const [form, setForm] = useState({ name: '', price: '', image_url: '', description: '' });
    const [editId, setEditId] = useState(null);
    const [errorMsg, setErrorMsg] = useState('');
    const [loading, setLoading] = useState(true);
    const role = getRole();
    const isAdmin = isStaffRole(role);

    const load = useCallback(async () => {
        setLoading(true);
        setErrorMsg('');
        try {
            const response = await apiFetch('/menu');
            if (!response.ok) throw new Error(`Не удалось загрузить меню (HTTP ${response.status})`);
            const data = await response.json();
            if (!Array.isArray(data)) throw new Error('Сервер вернул неожиданный формат меню');
            setDishes(data);
        } catch (error) {
            setErrorMsg(error.message || 'Не удалось загрузить меню');
            setDishes([]);
        } finally {
            setLoading(false);
        }
    }, []);

    // Загрузка данных выполняется после монтирования компонента.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    useEffect(() => { load(); }, [load]);

    const save = async () => {
        setErrorMsg('');
        if (!form.name.trim() || form.price === '') {
            showToast('Заполните название и цену', 'warning');
            return;
        }
        const body = { ...form, price: parseFloat(form.price) };
        const res = editId
            ? await apiFetch(`/menu/${editId}`, { method: 'PUT', body: JSON.stringify({ name: body.name, price: body.price }) })
            : await apiFetch('/menu', { method: 'POST', body: JSON.stringify(body) });
        if (res.ok) {
            setForm({ name: '', price: '', image_url: '', description: '' });
            setEditId(null);
            showToast(editId ? 'Блюдо обновлено' : 'Блюдо добавлено', 'success');
            load();
        } else {
            const text = await res.text();
            setErrorMsg(text || `Ошибка ${res.status}`);
            showToast('Не удалось сохранить блюдо', 'error');
        }
    };

    const remove = async (id) => {
        if (!confirm('Удалить блюдо?')) return;
        setErrorMsg('');
        const res = await apiFetch(`/menu/${id}`, { method: 'DELETE' });
        if (res.ok) {
            showToast('Блюдо удалено', 'success');
            load();
        } else {
            const text = await res.text();
            setErrorMsg(text || `Ошибка ${res.status}`);
            showToast('Не удалось удалить блюдо', 'error');
        }
    };

    const edit = (d) => {
        setEditId(d.item_id);
        setForm({ name: d.name, price: d.price, image_url: d.image_url || '', description: d.description || '' });
    };

    const addToCart = (dish) => {
        const cart = (() => {
            try {
                const saved = JSON.parse(localStorage.getItem('cart') || '[]');
                return Array.isArray(saved) ? saved.filter(item => item && Number.isInteger(item.item_id) && Number.isFinite(Number(item.price)) && Number.isFinite(Number(item.quantity))) : [];
            } catch { return []; }
        })();
        const existing = cart.find(i => i.item_id === dish.item_id);
        if (existing) {
            existing.quantity += 1;
        } else {
            cart.push({ ...dish, quantity: 1 });
        }
        localStorage.setItem('cart', JSON.stringify(cart));
        showToast(`"${dish.name}" добавлено в корзину`, 'success');
    };

    const filtered = dishes.filter(d => (d.name || '').toLowerCase().includes(search.toLowerCase()));

    return (
        <div>
            <h1 style={{ color: '#333' }}>Меню</h1>

            {errorMsg && <div role="alert" style={{ background: '#ffebee', color: '#c62828', padding: 12, borderRadius: 8, marginBottom: 15 }}>
                ⚠️ {errorMsg} <button onClick={load} style={{ marginLeft: 10 }}>Повторить</button>
            </div>}

            {isAdmin && (
                <>
                    {errorMsg && <div style={{ background: '#ffebee', color: '#c62828', padding: 12, borderRadius: 8, marginBottom: 15 }}>⚠️ {errorMsg}</div>}
                    <div style={{ background: '#fff', padding: 20, borderRadius: 12, marginBottom: 20, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
                        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                            <input placeholder="Название" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} style={{ padding: 10, border: '1px solid #ddd', borderRadius: 6, minWidth: 180 }} />
                            <input placeholder="Цена" type="number" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} style={{ padding: 10, border: '1px solid #ddd', borderRadius: 6, width: 90 }} />
                            <input placeholder="URL картинки" value={form.image_url} onChange={e => setForm({ ...form, image_url: e.target.value })} style={{ padding: 10, border: '1px solid #ddd', borderRadius: 6, minWidth: 220 }} />
                            <input placeholder="Описание" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} style={{ padding: 10, border: '1px solid #ddd', borderRadius: 6, minWidth: 220 }} />
                            <button onClick={save} style={{ padding: '10px 20px', background: '#bd7058', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer', fontWeight: 'bold' }}>
                                {editId ? 'Сохранить' : 'Добавить'}
                            </button>
                            {editId && <button onClick={() => { setEditId(null); setForm({ name: '', price: '', image_url: '', description: '' }); }} style={{ padding: '10px 16px', background: '#f5f5f5', border: '1px solid #ddd', borderRadius: 6, cursor: 'pointer' }}>Отмена</button>}
                        </div>
                    </div>
                </>
            )}

            <input placeholder="🔍 Поиск..." value={search} onChange={e => setSearch(e.target.value)} style={{ marginBottom: 15, padding: 10, width: '100%', maxWidth: 400, borderRadius: 8, border: '1px solid #ddd' }} />

            {loading ? <p>Загрузка...</p> : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 20 }}>
                    {filtered.map(d => (
                        <div key={d.item_id} style={{ background: '#fff', borderRadius: 12, overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.06)', border: '1px solid #f0f0f0' }}>
                            <DishImage url={d.image_url} name={d.name} />
                            <div style={{ padding: 15 }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <h3 style={{ margin: 0, fontSize: 16 }}>{d.name}</h3>
                                    <span style={{ background: '#bd7058', color: '#fff', padding: '4px 10px', borderRadius: 12, fontWeight: 'bold' }}>{d.price} ₽</span>
                                </div>
                                {d.description && <p style={{ color: '#666', fontSize: 13, lineHeight: 1.4 }}>{d.description}</p>}
                                <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                                    <button onClick={() => addToCart(d)} style={{ flex: 1, padding: 8, background: '#bd7058', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer', fontWeight: 'bold' }}>
                                        🛒 В корзину
                                    </button>
                                    {isAdmin && (
                                        <>
                                            <button onClick={() => edit(d)} style={{ padding: 8, background: '#fff', border: '1px solid #2196F3', color: '#2196F3', borderRadius: 6, cursor: 'pointer' }}>✏️</button>
                                            <button onClick={() => remove(d.item_id)} style={{ padding: 8, background: '#fff', border: '1px solid #bd7058', color: '#bd7058', borderRadius: 6, cursor: 'pointer' }}>🗑</button>
                                        </>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}