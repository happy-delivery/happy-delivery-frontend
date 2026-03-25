import { useState, useEffect, useCallback } from 'react';

// Module-level event bus: allows toast() to be called from anywhere (utils, hooks, etc.)
// without needing React context.
let listeners = [];

const emit = (toast) => {
  listeners.forEach(fn => fn(toast));
};

// Public API — call these from anywhere in the app
export const toast = {
  success: (message) => emit({ id: Date.now() + Math.random(), type: 'success', message }),
  error:   (message) => emit({ id: Date.now() + Math.random(), type: 'error',   message }),
  warning: (message) => emit({ id: Date.now() + Math.random(), type: 'warning', message }),
  info:    (message) => emit({ id: Date.now() + Math.random(), type: 'info',    message }),
};

const TYPE_STYLES = {
  success: 'bg-yellow-50 border-yellow-400 text-yellow-900',
  info:    'bg-yellow-50 border-yellow-300 text-yellow-800',
  warning: 'bg-amber-50  border-amber-400  text-amber-900',
  error:   'bg-red-50    border-red-400    text-red-900',
};

const TYPE_LABELS = {
  success: 'Success',
  info:    'Info',
  warning: 'Warning',
  error:   'Error',
};

const AUTO_DISMISS_MS = 4000;

function ToastItem({ id, type, message, onDismiss }) {
  useEffect(() => {
    const timer = setTimeout(() => onDismiss(id), AUTO_DISMISS_MS);
    return () => clearTimeout(timer);
  }, [id, onDismiss]);

  return (
    <div
      className={`flex items-start gap-3 px-4 py-3 rounded-xl border shadow-md text-sm max-w-sm w-full ${TYPE_STYLES[type]}`}
      role="alert"
    >
      <div className="flex-1 min-w-0">
        <p className="font-semibold">{TYPE_LABELS[type]}</p>
        <p className="mt-0.5 break-words">{message}</p>
      </div>
      <button
        onClick={() => onDismiss(id)}
        className="shrink-0 opacity-60 hover:opacity-100 transition-opacity text-lg leading-none mt-0.5"
        aria-label="Dismiss"
      >
        x
      </button>
    </div>
  );
}

// Mount this once at the root of the app (inside App.jsx)
export function ToastContainer() {
  const [toasts, setToasts] = useState([]);

  const add = useCallback((t) => {
    setToasts(prev => [...prev, t]);
  }, []);

  const remove = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  useEffect(() => {
    listeners.push(add);
    return () => {
      listeners = listeners.filter(fn => fn !== add);
    };
  }, [add]);

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 items-end"
      aria-live="polite"
      aria-atomic="false"
    >
      {toasts.map(t => (
        <ToastItem key={t.id} {...t} onDismiss={remove} />
      ))}
    </div>
  );
}
