import { useState, useEffect, useCallback } from 'react';
import { apiFetch } from '../api';
import { showToast } from '../components/toast';

function getRole() {
    const token = localStorage.getItem('token');
    if (!token) return null;
    try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        return payload.role;
    } catch { return null; }
}


const cp1251High = `ЂЃ‚ѓ„…†‡€‰Љ‹ЊЌЋЏђ‘’“”•–—�™љ›њќћџ ЎўЈ¤Ґ¦§Ё©Є«¬­®Ї°±Ііґµ¶·ё№є»јЅѕїАБВГДЕЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯабвгдежзийклмнопрстуфхцчшщъыьэюя`;

function repairMojibake(value) {
    if (typeof value !== 'string' || !/[РС][А-Яа-яЁёЃѓќљњћџ]/.test(value)) return value || '';
    const bytes = [];
    for (const ch of value) {
        const code = ch.codePointAt(0);
        if (code < 0x80) bytes.push(code);
        else {
            const index = cp1251High.indexOf(ch);
            if (index < 0 || index === 0x18) return value;
            bytes.push(index + 0x80);
        }
    }
    try {
        const fixed = new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(bytes));
        return fixed.includes('�') ? value : fixed;
    } catch { return value; }
}

function displayItems(value) {
    const fixed = repairMojibake(value || 'Нет данных');
    return fixed.replace(/\((\d+)\)/g, '($1 шт)');
}

function displayStatus(value) {
    const fixed = repairMojibake((value || '').trim());
    const key = fixed.toLowerCase();
    const labels = {
        new: 'Новый', 'новый': 'Новый',
        in_progress: 'В процессе', 'в процессе': 'В процессе',
        paid: 'Оплачен', 'оплачен': 'Оплачен', 'оплачено': 'Оплачен',
        cancelled: 'Отменён', 'отменён': 'Отменён', 'отменен': 'Отменён'
    };
    return labels[key] || (fixed || 'Статус не указан');
}

export default function Orders() {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState('');
    const role = getRole();
    const isAdmin = role !== 'user' && role !== null;

    const load = useCallback(async () => {
        setLoading(true);
        setErrorMsg('');
        try {
            const response = await apiFetch('/orders');
            if (!response.ok) throw new Error(`Не удалось загрузить заказы (HTTP ${response.status})`);
            const data = await response.json();
            if (!Array.isArray(data)) throw new Error('Сервер вернул неожиданный формат заказов');
            setOrders(data);
        } catch (error) {
            setErrorMsg(error.message || 'Не удалось загрузить заказы');
            setOrders([]);
        } finally {
            setLoading(false);
        }
    }, []);
    useEffect(() => { load(); }, [load]);

    const setStatus = async (id, status) => {
        setErrorMsg('');
        const res = await apiFetch(`/orders/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) });
        if (res.ok) {
            showToast('Статус заказа обновлён.', 'success');
            load();
        } else {
            const text = await res.text();
            setErrorMsg(text || `Ошибка ${res.status}`);
            showToast('Не удалось обновить статус', 'error');
        }
    };

    const remove = async (id) => {
        if (!confirm('Удалить заказ?')) return;
        const res = await apiFetch(`/orders/${id}`, { method: 'DELETE' });
        if (res.ok) {
            showToast('Заказ удалён', 'success');
            load();
        } else {
            const text = await res.text();
            setErrorMsg(text || `Ошибка ${res.status}`);
            showToast('Не удалось удалить заказ', 'error');
        }
    };

    // Всегда сначала восстанавливаем UTF-8 текст, затем переводим статус.
    // Важно: API/БД могут вернуть старые статусы в виде mojibake (РќРѕРІС‹Р№).
    const statusLabel = (status) => displayStatus(status);

    const normalizedStatus = (status) => {
        const label = displayStatus(status).toLowerCase();
        return ({
            'новый': 'new',
            'в процессе': 'in_progress',
            'оплачен': 'paid',
            'отменён': 'cancelled',
            'отменен': 'cancelled',
        })[label] || (['new', 'in_progress', 'paid', 'cancelled'].includes((status || '').toLowerCase()) ? status.toLowerCase() : 'new');
    };

    const badge = (status) => {
        const s = normalizedStatus(status);
        if (s === 'paid') return { background: '#e8f3ee', color: '#245b4e' };
        if (s === 'cancelled') return { background: '#faece8', color: '#873f32' };
        return { background: '#f7f1e4', color: '#795c2d' };
    };

    return (
        <div>
            <h1 style={{ color: '#333' }}>{isAdmin ? 'Управление заказами' : 'Мои заказы'}</h1>
            {errorMsg && <div role="alert" style={{ background: '#ffebee', color: '#c62828', padding: 10, borderRadius: 8, marginBottom: 12 }}>
                ⚠️ {errorMsg} <button onClick={load} style={{ marginLeft: 10 }}>Повторить</button>
            </div>}
            {loading ? <p>Загрузка...</p> : (
                <div style={{ background: '#fff', borderRadius: 12, overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead style={{ background: '#f8f8f8' }}>
                            <tr>
                                <th style={{ padding: 14, textAlign: 'left', borderBottom: '2px solid #e0e0e0' }}>ID</th>
                                <th style={{ padding: 14, textAlign: 'left', borderBottom: '2px solid #e0e0e0' }}>Состав</th>
                                <th style={{ padding: 14, textAlign: 'left', borderBottom: '2px solid #e0e0e0' }}>Сумма</th>
                                <th style={{ padding: 14, textAlign: 'left', borderBottom: '2px solid #e0e0e0' }}>Статус</th>
                                {isAdmin && <th style={{ padding: 14, textAlign: 'left', borderBottom: '2px solid #e0e0e0' }}>Действия</th>}
                            </tr>
                        </thead>
                        <tbody>
                            {orders.map((o, i) => (
                                <tr key={`${o.order_id}-${i}`} style={{ borderBottom: '1px solid #f0f0f0' }}>
                                    <td style={{ padding: 14 }}>#{o.order_id}</td>
                                    <td style={{ padding: 14, maxWidth: 300, fontSize: 13, color: '#666' }}>{displayItems(o.items_list)}</td>
                                    <td style={{ padding: 14, fontWeight: 'bold', color: '#bd7058' }}>{o.total_amount} ₽</td>
                                    <td style={{ padding: 14 }}>
                                        <span style={{ padding: '5px 10px', borderRadius: 16, fontSize: 12, fontWeight: 'bold', ...badge(o.status) }}>
                                            {statusLabel(o.status)}
                                        </span>
                                    </td>
                                    {isAdmin && (
                                        <td style={{ padding: 14 }}>
                                            <select value={normalizedStatus(o.status)} onChange={e => setStatus(o.order_id, e.target.value)} style={{ padding: 6, borderRadius: 6, border: '1px solid #ddd', marginRight: 8 }}>
                                                <option value="new">Новый</option>
                                                <option value="in_progress">В процессе</option>
                                                <option value="paid">Оплачен</option>
                                                <option value="cancelled">Отменён</option>
                                            </select>
                                            <button onClick={() => remove(o.order_id)} style={{ padding: '6px 10px', background: '#fff', border: '1px solid #bd7058', color: '#bd7058', borderRadius: 6, cursor: 'pointer' }}>🗑</button>
                                        </td>
                                    )}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}