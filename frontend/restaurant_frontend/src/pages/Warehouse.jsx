import { apiFetch } from '../api';
import { useState, useEffect } from 'react';

export default function Warehouse() {
    const [products, setProducts] = useState([]);

    useEffect(() => {
        apiFetch('/products')
            .then(res => res.json())
            .then(data => setProducts(data))
            .catch(err => console.error(err));
    }, []);

    return (
        <div>
            <h1 style={{ color: '#1a202c', marginBottom: '30px' }}>📦 Склад (Продукты)</h1>
            <div className="card">
                {products.length === 0 ? <p>На складе пусто...</p> : (
                    <table>
                        <thead>
                            <tr>
                                <th>ID</th><th>Название</th><th>Остаток (кг)</th><th>Мин. остаток (кг)</th>
                            </tr>
                        </thead>
                        <tbody>
                            {products.map(p => (
                                <tr key={p.product_id}>
                                    <td>#{p.product_id}</td>
                                    <td>{p.name}</td>
                                    <td style={{ color: p.current_stock_kg < p.min_stock_kg ? 'red' : 'green', fontWeight: 'bold' }}>
                                        {p.current_stock_kg}
                                    </td>
                                    <td>{p.min_stock_kg}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
}