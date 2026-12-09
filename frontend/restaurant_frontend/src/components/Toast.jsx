import { useState, useEffect } from 'react';
import { subscribeToToast } from './toast';

const colors = {
    success: { bg: '#e8f3ee', border: '#39836f', text: '#245b4e', icon: '✓' },
    error: { bg: '#faece8', border: '#bd624d', text: '#873f32', icon: '!' },
    info: { bg: '#eaf1f3', border: '#527b86', text: '#31535d', icon: 'i' },
    warning: { bg: '#f7f1e4', border: '#b28a45', text: '#795c2d', icon: '!' },
};

export function ToastContainer() {
    const [toasts, setToasts] = useState([]);

    useEffect(() => {
        const unsubscribe = subscribeToToast((toast) => {
            setToasts(prev => [...prev, toast]);
            setTimeout(() => {
                setToasts(prev => prev.filter(t => t.id !== toast.id));
            }, 3000);
        });
        return unsubscribe;
    }, []);

    return (
        <div style={{
            position: 'fixed', top: 20, right: 20, zIndex: 99999,
            display: 'flex', flexDirection: 'column', gap: 10, maxWidth: 380
        }}>
            {toasts.map(t => {
                const c = colors[t.type] || colors.info;
                return (
                    <div key={t.id} style={{
                        background: c.bg, borderLeft: `4px solid ${c.border}`, color: c.text,
                        padding: '14px 18px', borderRadius: 8, boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                        fontSize: 14, fontWeight: 500, display: 'flex', alignItems: 'center', gap: 10
                    }}>
                        <span style={{ fontSize: 20 }}>{c.icon}</span>
                        <span>{t.message}</span>
                    </div>
                );
            })}
        </div>
    );
}