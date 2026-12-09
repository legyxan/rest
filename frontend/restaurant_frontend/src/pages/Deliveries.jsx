import { apiFetch } from '../api';
import { useState, useEffect } from 'react';

export default function Deliveries() {
    const [deliveries, setDeliveries] = useState([]);

    useEffect(() => {
        apiFetch('/deliveries')
            .then(res => res.json())
            .then(data => setDeliveries(data))
            .catch(err => console.error(err));
    }, []);

    return (
        <div>
            <h1 style={{ color: '#1a202c', marginBottom: '30px' }}>🚚 Поставки</h1>
            <div className="card">
                <table>
                    <thead>
                        <tr>
                            <th>ID Поставки</th>
                            <th>Дата</th>
                            <th>Количество (кг)</th>
                            <th>Статус</th>
                        </tr>
                    </thead>
                    <tbody>
                        {deliveries.map(d => (
                            <tr key={d.delivery_id}>
                                <td>#{d.delivery_id}</td>
                                <td>{d.delivery_date}</td>
                                <td>{d.quantity_kg}</td>
                                <td><span className="status-badge">{d.status}</span></td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}