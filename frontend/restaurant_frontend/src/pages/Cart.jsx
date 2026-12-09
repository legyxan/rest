import { useState } from 'react';
import { apiFetch } from '../api';
import { showToast } from '../components/toast';

export default function Cart() {
    // Ленивая инициализация — читаем localStorage один раз при монтировании
    const [cart, setCart] = useState(() => {
        try {
            const saved = JSON.parse(localStorage.getItem('cart') || '[]');
            return Array.isArray(saved) ? saved : [];
        } catch { return []; }
    });
    const [submitting, setSubmitting] = useState(false);

    const total = cart.reduce((s, i) => s + i.price * i.quantity, 0);

    const checkout = async () => {
        if (!cart.length) { showToast('Корзина пуста', 'warning'); return; }
        if (submitting) return;
        setSubmitting(true);
        try {
            const res = await apiFetch('/orders', {
                method: 'POST',
                body: JSON.stringify({
                    items: cart.map(i => ({ item_id: i.item_id, quantity: i.quantity, price: i.price }))
                })
            });
            const data = await res.json().catch(() => ({}));
            if (res.ok) {
                showToast(`Заказ №${data.order_id} успешно отправлен на кухню!`, 'success');
                localStorage.removeItem('cart');
                setCart([]);
            } else {
                showToast(data.message || data.error || `Не удалось оформить заказ (ошибка ${res.status}).`, 'error');
            }
        } catch (error) {
            showToast(error.message || 'Не удалось отправить заказ. Проверьте соединение.', 'error');
        } finally {
            setSubmitting(false);
        }
    };

    const clear = () => { localStorage.removeItem('cart'); setCart([]); };

    return (
        <div>
            <h1 style={{ color: '#333' }}>🛒 Корзина</h1>
            <div style={{ background: '#fff', padding: 20, borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
                {cart.length === 0 ? <p>Корзина пуста. Добавьте блюда из меню.</p> : (
                    <>
                        <ul style={{ listStyle: 'none', padding: 0 }}>
                            {cart.map(i => (
                                <li key={i.item_id} style={{ padding: '8px 0', borderBottom: '1px solid #f0f0f0' }}>
                                    {i.name} x {i.quantity} = <b>{i.price * i.quantity} ₽</b>
                                </li>
                            ))}
                        </ul>
                        <h3>Итого к оплате: {total} ₽</h3>
                        <p style={{ color: '#718078', fontSize: 13 }}>Заказ будет оформлен от имени вашего аккаунта. Столик можно забронировать отдельно.</p>
                        <div style={{ display: 'flex', gap: 10, marginTop: 15, flexWrap: 'wrap' }}>
                            <button onClick={checkout} disabled={submitting} style={{ padding: '10px 20px', background: '#bd7058', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer', fontWeight: 'bold' }}>{submitting ? 'Отправка…' : 'Отправить заказ'}</button>
                            <button onClick={clear} style={{ padding: '10px 20px', background: '#fff', color: '#bd7058', border: '1px solid #bd7058', borderRadius: 8, cursor: 'pointer' }}>Очистить</button>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}