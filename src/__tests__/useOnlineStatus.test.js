import { renderHook, act } from '@testing-library/react';
import '@testing-library/jest-dom';

// Mock toast before importing the hook
jest.mock('../components/Toast', () => ({
  toast: {
    success: jest.fn(),
    warning: jest.fn(),
    error: jest.fn(),
    info: jest.fn(),
  },
}));

const { toast } = require('../components/Toast');
const { useOnlineStatus } = require('../hooks/useOnlineStatus');

describe('useOnlineStatus', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Default to online
    Object.defineProperty(navigator, 'onLine', {
      configurable: true,
      value: true,
    });
  });

  test('returns true when browser is online', () => {
    const { result } = renderHook(() => useOnlineStatus());
    expect(result.current).toBe(true);
  });

  test('calls toast.warning when offline event fires', () => {
    renderHook(() => useOnlineStatus());

    act(() => {
      window.dispatchEvent(new Event('offline'));
    });

    expect(toast.warning).toHaveBeenCalledWith('You are offline. Changes will not be saved.');
  });

  test('calls toast.success when online event fires', () => {
    renderHook(() => useOnlineStatus());

    act(() => {
      window.dispatchEvent(new Event('offline'));
      window.dispatchEvent(new Event('online'));
    });

    expect(toast.success).toHaveBeenCalledWith('Connection restored.');
  });

  test('returns false after offline event', () => {
    const { result } = renderHook(() => useOnlineStatus());

    act(() => {
      window.dispatchEvent(new Event('offline'));
    });

    expect(result.current).toBe(false);
  });

  test('returns true after online event following offline', () => {
    const { result } = renderHook(() => useOnlineStatus());

    act(() => {
      window.dispatchEvent(new Event('offline'));
    });
    expect(result.current).toBe(false);

    act(() => {
      window.dispatchEvent(new Event('online'));
    });
    expect(result.current).toBe(true);
  });
});
