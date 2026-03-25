import { useState, useEffect } from 'react';
import { toast } from '../components/Toast';

// Detects browser online/offline status and shows toast notifications.
// Use this hook once at the app root level (App.jsx).
export const useOnlineStatus = () => {
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      toast.success('Connection restored.');
    };

    const handleOffline = () => {
      setIsOnline(false);
      toast.warning('You are offline. Changes will not be saved.');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
};
