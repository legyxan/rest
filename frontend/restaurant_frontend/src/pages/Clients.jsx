import { useState, useEffect, useCallback } from 'react';
import { apiFetch } from '../api';
import { showToast } from '../components/toast';

export default function Clients() {
    const [rows, setRows] = useState([]);
    const [loading, setLoading] = useState(true);
    const load = useCallback(async () => { setLoading(true); try { const r = await apiFetch('/clients'); const d = await r.json().catch(() => []); if (!r.ok) throw new Error(d.error || `HTTP ${r.status}`); setRows(Array.isArray(d) ? d : []); } catch (e) { showToast(e.message || 'Не удалось загрузить клиентов', 'error'); } finally { setLoading(false); } }, []);
    useEffect(() => { load(); }, [load]);
    const remove = async (id) => { if (!window.confirm('Удалить аккаунт клиента? История заказов и броней останется без персональных данных.')) return; try { const r = await apiFetch(`/clients/${id}`, { method: 'DELETE' }); const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || `HTTP ${r.status}`); showToast('Клиент удалён', 'success'); load(); } catch (e) { showToast(e.message || 'Не удалось удалить клиента', 'error'); } };
    return (
        <div>
            <h1 style={{ color: '#333' }}>Клиенты</h1>
            {loading ? <p>Загрузка...</p> : (
                <div style={{ background: '#fff', borderRadius: 12, overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead style={{ background: '#f8f8f8' }}>
                            <tr>{['ID', 'ФИО', 'Телефон', 'Email', 'Баллы', 'Действия'].map(h => <th key={h} style={{ padding: 14, textAlign: 'left', borderBottom: '2px solid #e0e0e0' }}>{h}</th>)}</tr>
                        </thead>
                        <tbody>
                            {rows.map(c => (
                                <tr key={c.client_id} style={{ borderBottom: '1px solid #f0f0f0' }}>
                                    <td style={{ padding: 14 }}>{c.client_id}</td>
                                    <td style={{ padding: 14 }}>{c.full_name}</td>
                                    <td style={{ padding: 14 }}>{c.phone || '—'}</td>
                                    <td style={{ padding: 14, color: '#2196F3' }}>{c.email || '—'}</td>
                                    <td style={{ padding: 14, fontWeight: 'bold', color: '#bd7058' }}>{c.loyalty_points}</td>
                                    <td style={{ padding: 14 }}><button onClick={() => remove(c.client_id)} style={{ padding: '7px 10px', borderRadius: 7, border: '1px solid #c65b4b', color: '#b54738', background: 'transparent', cursor: 'pointer' }}>Удалить</button></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}