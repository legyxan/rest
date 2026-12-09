
let listener = null;

export function showToast(message, type = 'success') {
    if (listener) {
        listener({ message, type, id: Date.now() });
    }
}

export function subscribeToToast(fn) {
    listener = fn;
    return () => {
        listener = null;
    };
}
