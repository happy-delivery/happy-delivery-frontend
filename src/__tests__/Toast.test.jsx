import React from 'react';
import { render, screen, act } from '@testing-library/react';
import '@testing-library/jest-dom';
import { ToastContainer, toast } from '../components/Toast';

// Use fake timers to control auto-dismiss
beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.runAllTimers();
  jest.useRealTimers();
});

const renderContainer = () => render(<ToastContainer />);

describe('ToastContainer + toast', () => {
  test('renders nothing when no toasts are queued', () => {
    const { container } = renderContainer();
    expect(container.firstChild).toBeNull();
  });

  test('displays a success toast message', () => {
    renderContainer();

    act(() => {
      toast.success('Upload complete');
    });

    expect(screen.getByText('Upload complete')).toBeInTheDocument();
    expect(screen.getByText('Success')).toBeInTheDocument();
  });

  test('displays an error toast message', () => {
    renderContainer();

    act(() => {
      toast.error('Something failed');
    });

    expect(screen.getByText('Something failed')).toBeInTheDocument();
    expect(screen.getByText('Error')).toBeInTheDocument();
  });

  test('displays a warning toast', () => {
    renderContainer();

    act(() => {
      toast.warning('You are offline.');
    });

    expect(screen.getByText('You are offline.')).toBeInTheDocument();
    expect(screen.getByText('Warning')).toBeInTheDocument();
  });

  test('auto-dismisses after 4 seconds', () => {
    renderContainer();

    act(() => {
      toast.info('Auto dismiss me');
    });

    expect(screen.getByText('Auto dismiss me')).toBeInTheDocument();

    act(() => {
      jest.advanceTimersByTime(4100);
    });

    expect(screen.queryByText('Auto dismiss me')).not.toBeInTheDocument();
  });

  test('multiple toasts can be shown simultaneously', () => {
    renderContainer();

    act(() => {
      toast.success('First message');
      toast.error('Second message');
    });

    expect(screen.getByText('First message')).toBeInTheDocument();
    expect(screen.getByText('Second message')).toBeInTheDocument();
  });
});
