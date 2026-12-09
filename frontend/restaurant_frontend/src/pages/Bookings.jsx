import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '../api';
import { showToast } from '../components/toast';

function roleFromToken() {
  try {
    const token = localStorage.getItem('token');
    if (!token) return '';
    const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = part + '='.repeat((4 - part.length % 4) % 4);
    return String(JSON.parse(decodeURIComponent(Array.from(atob(padded), c =>
      '%' + c.charCodeAt(0).toString(16).padStart(2, '0')).join(''))).role || '').trim().toLowerCase();
  } catch { return ''; }
}

export default function Bookings() {
  const role = roleFromToken();
  const isCustomer = ['user', 'client', 'customer'].includes(role);
  const isAdmin = !isCustomer;
  const [rows, setRows] = useState([]);
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ table_id: '', booking_date: '', guest_count: '2' });

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const response = await apiFetch('/bookings');
      const data = await response.json().catch(() => []);
      if (!response.ok) throw new Error(data.error || `Ошибка загрузки (${response.status})`);
      setRows(Array.isArray(data) ? data : []);
      if (isCustomer) {
        const tableResponse = await apiFetch('/tables');
        const tableData = await tableResponse.json().catch(() => []);
        if (!tableResponse.ok) throw new Error(tableData.error || 'Не удалось загрузить столики');
        setTables(Array.isArray(tableData) ? tableData : []);
      }
    } catch (e) { setError(e.message || 'Не удалось загрузить бронирования'); }
    finally { setLoading(false); }
  }, [isAdmin]);

  useEffect(() => { load(); }, [load]);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.table_id || !form.booking_date) { showToast('Выберите столик и дату', 'warning'); return; }
    setSaving(true);
    try {
      const response = await apiFetch('/bookings', { method: 'POST', body: JSON.stringify({
        table_id: Number(form.table_id), guest_count: Number(form.guest_count), booking_date: form.booking_date.replace('T', ' ') + ':00'
      }) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || `Ошибка ${response.status}`);
      showToast('Столик успешно забронирован', 'success');
      setForm({ table_id: '', booking_date: '', guest_count: '2' });
      await load();
    } catch (e) { showToast(e.message || 'Не удалось создать бронь', 'error'); }
    finally { setSaving(false); }
  };

  return <div className="bookings-page">
    <h1>{isAdmin ? 'Бронирования ресторана' : 'Забронировать столик'}</h1>
    {!isAdmin && <form onSubmit={submit} style={{ background: 'var(--card-bg, #fff)', padding: 20, borderRadius: 12, marginBottom: 22, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'end' }}>
      <label style={{ display: 'grid', gap: 6 }}>Столик
        <select required value={form.table_id} onChange={e => setForm({ ...form, table_id: e.target.value })} style={{ padding: 11, borderRadius: 8, border: '1px solid #ccd5d1', minWidth: 190 }}>
          <option value="">Выберите столик</option>
          {tables.filter(t => !t.status || ['free', 'свободен', 'свободно'].includes(String(t.status).toLowerCase())).map(t => <option key={t.table_id} value={t.table_id}>Стол №{t.table_number} · до {t.capacity} гостей</option>)}
        </select>
      </label>
      <label style={{ display: 'grid', gap: 6 }}>Дата и время
        <input type="datetime-local" required min={new Date(Date.now() + 60 * 60 * 1000).toISOString().slice(0,16)} value={form.booking_date} onChange={e => setForm({ ...form, booking_date: e.target.value })} style={{ padding: 10, borderRadius: 8, border: '1px solid #ccd5d1' }} />
      </label>
      <label style={{ display: 'grid', gap: 6 }}>Количество гостей
        <input type="number" min="1" max="20" required value={form.guest_count} onChange={e => setForm({ ...form, guest_count: e.target.value })} style={{ padding: 10, borderRadius: 8, border: '1px solid #ccd5d1', width: 110 }} />
      </label>
      <button disabled={saving} type="submit" style={{ padding: '11px 18px', border: 0, borderRadius: 8, background: '#bd7058', color: '#fff', fontWeight: 700 }}>{saving ? 'Бронируем…' : 'Забронировать'}</button>
    </form>}
    {error && <div role="alert" style={{ padding: 12, background: '#ffebee', color: '#a52828', borderRadius: 8, marginBottom: 12 }}>{error} <button onClick={load}>Повторить</button></div>}
    {loading ? <p>Загрузка бронирований…</p> : <div style={{ background: 'var(--card-bg, #fff)', borderRadius: 12, overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}><thead><tr>{(isAdmin ? ['№ брони','Клиент','Столик','Дата и время','Гостей','Статус'] : ['№ брони','Столик','Дата и время','Гостей','Статус']).map(h => <th key={h} style={{ padding: 13, textAlign: 'left', borderBottom: '1px solid #dfe6e2' }}>{h}</th>)}</tr></thead>
        <tbody>{rows.length ? rows.map(b => <tr key={b.booking_id} style={{ borderBottom: '1px solid #edf0ee' }}>
          <td style={{ padding: 13 }}>#{b.booking_id}</td>{isAdmin && <td style={{ padding: 13 }}>{b.client_name}</td>}
          <td style={{ padding: 13 }}>{b.table_number ? `Стол №${b.table_number}` : '—'}</td>
          <td style={{ padding: 13 }}>{b.booking_date ? new Date(b.booking_date.replace(' ', 'T')).toLocaleString('ru-RU') : '—'}</td>
          <td style={{ padding: 13 }}>{b.guest_count}</td><td style={{ padding: 13 }}>{b.status === 'active' ? 'Активна' : b.status}</td>
        </tr>) : <tr><td colSpan={isAdmin ? 6 : 5} style={{ padding: 18, textAlign: 'center', color: '#7b8580' }}>Бронирований пока нет</td></tr>}</tbody>
      </table>
    </div>}
  </div>;
}
