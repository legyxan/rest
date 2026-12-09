import { useState, useEffect } from 'react';
import { apiFetch } from '../api';

export default function Suppliers() {
    const [rows, setRows] = useState([]);
    const [loading, setLoading] = useState(true);
    useEffect(() => {
        apiFetch('/suppliers').then(r => r.json())
            .then(d => { setRows(Array.isArray(d) ? d : []); setLoading(false); })
            .catch(() => setLoading(false));
    }, []);
    return (
        <div>
            <h1 style={{ color: '#333' }}>Поставщики</h1>
            {loading ? <p>Загрузка...</p> : (
                <div style={{ background: '#fff', borderRadius: 12, overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead style={{ background: '#f8f8f8' }}>
                            <tr><th style={{ padding: 14, textAlign: 'left', borderBottom: '2px solid #e0e0e0' }}>ID</th>
                                <th style={{ padding: 14, textAlign: 'left', borderBottom: '2px solid #e0e0e0' }}>Название</th></tr>
                        </thead>
                        <tbody>
                            {rows.map(s => (
                                <tr key={s.supplier_id} style={{ borderBottom: '1px solid #f0f0f0' }}>
                                    <td style={{ padding: 14 }}>{s.supplier_id}</td>
                                    <td style={{ padding: 14 }}>{s.name}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}