import { useCallback, useEffect, useMemo, useState } from 'react';
import { apiFetch } from '../api';

function formatKg(value) {
  return `${Number(value || 0).toLocaleString('ru-RU', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })} кг`;
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const endpoints = ['/menu', '/orders', '/clients', '/bookings', '/products'];
      const responses = await Promise.all(endpoints.map(path => apiFetch(path)));
      const values = await Promise.all(responses.map(async (response, index) => {
        const value = await response.json().catch(() => null);
        if (!response.ok) {
          throw new Error(value?.error || value?.message || `Запрос ${endpoints[index]} завершился с HTTP ${response.status}`);
        }
        if (!Array.isArray(value)) {
          throw new Error(`Сервер вернул неверный формат: ${endpoints[index]}`);
        }
        return value;
      }));

      const [menu, orders, clients, bookings, products] = values;
      const revenue = orders
        .filter(order => ['paid', 'оплачен', 'оплачено'].includes(String(order.status).toLowerCase()))
        .reduce((sum, order) => sum + Number(order.total_amount || 0), 0);

      const normalizedProducts = products.map(product => ({
        ...product,
        current_stock_kg: Number(product.current_stock_kg || 0),
        min_stock_kg: Number(product.min_stock_kg || 0),
      }));

      const totalStockKg = normalizedProducts.reduce((sum, product) => sum + product.current_stock_kg, 0);
      const lowStockCount = normalizedProducts.filter(product => product.current_stock_kg <= product.min_stock_kg).length;

      setData({
        dishes: menu.length,
        orders: orders.length,
        clients: clients.length,
        bookings: bookings.length,
        revenue,
        products: normalizedProducts,
        productKinds: normalizedProducts.length,
        totalStockKg,
        lowStockCount,
      });
    } catch (e) {
      setError(e.message || 'Не удалось загрузить обзор');
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const chartProducts = useMemo(() => {
    if (!data?.products) return [];
    // Показываем все продукты: иначе товары с малым остатком могли не попасть
    // в первые 10 позиций и пользователь не видел их оранжевое выделение.
    return [...data.products].sort((a, b) => {
      const aLow = a.current_stock_kg <= a.min_stock_kg;
      const bLow = b.current_stock_kg <= b.min_stock_kg;
      if (aLow !== bLow) return aLow ? -1 : 1;
      return a.current_stock_kg - b.current_stock_kg;
    });
  }, [data]);

  const maxStock = Math.max(1, ...chartProducts.map(product => product.current_stock_kg));

  if (loading) return <p>Загружаем обзор…</p>;
  if (error) {
    return (
      <div role="alert" style={{ padding: 16, borderRadius: 10, background: '#fff0ed', color: '#963e2e' }}>
        Не удалось загрузить обзор: {error}
        <button onClick={load} style={{ marginLeft: 10 }}>Повторить</button>
      </div>
    );
  }

  const cards = [
    { t: 'Блюд в меню', v: data.dishes, c: '#bd7058', bg: '#fff5f5' },
    { t: 'Заказов', v: data.orders, c: '#2196F3', bg: '#e3f2fd' },
    { t: 'Клиентов', v: data.clients, c: '#4CAF50', bg: '#e8f5e9' },
    { t: 'Броней', v: data.bookings, c: '#9C27B0', bg: '#f3e5f5' },
    { t: 'Выручка', v: `${data.revenue.toLocaleString('ru-RU', { maximumFractionDigits: 0 })} ₽`, c: '#FF9800', bg: '#fff3e0' },
    { t: 'Видов продуктов', v: data.productKinds, c: '#287c78', bg: '#e8f5f3' },
    { t: 'Общий остаток', v: formatKg(data.totalStockKg), c: '#3769a8', bg: '#edf3fc' },
    { t: 'Ниже минимального остатка', v: data.lowStockCount, c: '#b45309', bg: '#fff7ed' },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <h1>Обзор ресторана</h1>
        <button onClick={load}>Обновить</button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(190px,1fr))', gap: 18, marginTop: 20 }}>
        {cards.map(card => (
          <div key={card.t} style={{ background: card.bg, padding: 23, borderRadius: 12, border: `1px solid ${card.c}33` }}>
            <div style={{ color: card.c, fontSize: 13, fontWeight: 700, textTransform: 'uppercase' }}>{card.t}</div>
            <div style={{ fontSize: 30, fontWeight: 750, marginTop: 10, color: '#27312d' }}>{card.v}</div>
          </div>
        ))}
      </div>

      <section style={{ marginTop: 28, padding: 22, borderRadius: 14, background: '#fff', border: '1px solid #e5e7eb' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
          <div>
            <h2 style={{ margin: 0, color: '#27312d' }}>Остатки продуктов на складе</h2>
            <p style={{ margin: '6px 0 0', color: '#68736d' }}>Количество в килограммах · показаны все продукты, товары с остатком на уровне минимума или ниже выделены оранжевым</p>
          </div>
          <strong style={{ color: '#3769a8', fontSize: 18 }}>Всего: {formatKg(data.totalStockKg)}</strong>
        </div>

        {chartProducts.length === 0 ? (
          <p style={{ color: '#68736d', marginTop: 22 }}>На складе пока нет продуктов для отображения графика.</p>
        ) : (
          <div role="img" aria-label="Горизонтальная диаграмма остатков продуктов на складе" style={{ display: 'grid', gap: 15, marginTop: 24 }}>
            {chartProducts.map(product => {
              const width = Math.max(1, (product.current_stock_kg / maxStock) * 100);
              const isLow = product.current_stock_kg <= product.min_stock_kg;
              return (
                <div key={product.product_id} style={{ display: 'grid', gridTemplateColumns: 'minmax(100px, 190px) minmax(80px, 1fr) 90px', alignItems: 'center', gap: 12 }}>
                  <span title={product.name} style={{ color: '#34413a', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {product.name}
                  </span>
                  <div style={{ height: 18, borderRadius: 20, background: '#edf0f2', overflow: 'hidden' }}>
                    <div style={{ width: `${width}%`, height: '100%', borderRadius: 20, background: isLow ? '#d97706' : '#438b82', minWidth: 3 }} />
                  </div>
                  <span style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums', color: isLow ? '#b45309' : '#34413a', fontWeight: 700 }}>
                    {formatKg(product.current_stock_kg)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, marginTop: 18, fontSize: 13, color: '#68736d' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}><span style={{ width: 12, height: 12, borderRadius: 3, background: '#438b82' }} /> Остаток выше минимального</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}><span style={{ width: 12, height: 12, borderRadius: 3, background: '#d97706' }} /> Остаток равен минимуму или ниже</span>
        </div>
        {data.lowStockCount > 0 && (
          <p style={{ margin: '14px 0 0', padding: 12, borderRadius: 8, background: '#fff7ed', color: '#9a5410' }}>
            Внимание: у {data.lowStockCount} {data.lowStockCount === 1 ? 'продукта' : 'продуктов'} остаток достиг минимального значения или опустился ниже него. Они выделены оранжевым цветом.
          </p>
        )}
      </section>
    </div>
  );
}
