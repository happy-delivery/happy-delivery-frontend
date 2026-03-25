import { io } from 'socket.io-client';
import { supabase } from './supabase';

const SOCKET_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:5000';

let socket = null;

// Optional callback for connection status changes.
// Components can subscribe via onConnectionStatus() to show UI indicators.
let connectionStatusCallback = null;

export const onConnectionStatus = (callback) => {
  connectionStatusCallback = callback;
};

const notifyStatus = (status, detail) => {
  if (connectionStatusCallback) connectionStatusCallback(status, detail);
};

// Initialize socket connection with robust reconnection settings
export const initializeSocket = async () => {
  if (socket?.connected) {
    return socket;
  }

  const { data: { session } } = await supabase.auth.getSession();
  if (!session) {
    console.error('No authenticated user found — cannot open socket');
    return null;
  }

  try {
    const token = session.access_token;

    socket = io(SOCKET_URL, {
      auth: { token },
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 30000,   // Cap at 30 seconds
      reconnectionAttempts: Infinity, // Never give up
      randomizationFactor: 0.5,       // Jitter to prevent thundering herd
    });

    socket.on('connect', () => {
      console.log('Socket connected:', socket.id);
      notifyStatus('connected');
    });

    socket.on('disconnect', (reason) => {
      console.log('Socket disconnected:', reason);
      notifyStatus('disconnected', reason);
    });

    socket.on('reconnecting', (attempt) => {
      notifyStatus('reconnecting', attempt);
    });

    socket.on('connect_error', (error) => {
      console.error('Socket connection error:', error.message);
      notifyStatus('error', error.message);
    });

    return socket;
  } catch (error) {
    console.error('Error initializing socket:', error);
    return null;
  }
};

// Get existing socket instance
export const getSocket = () => socket;

// Disconnect socket
export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

// Join a delivery room
export const joinDeliveryRoom = (deliveryId) => {
  if (socket && deliveryId) socket.emit('join-delivery', { deliveryId });
};

// Leave a delivery room
export const leaveDeliveryRoom = (deliveryId) => {
  if (socket && deliveryId) socket.emit('leave-delivery', { deliveryId });
};

// Send location update
export const sendLocationUpdate = (location) => {
  if (socket) socket.emit('location-update', location);
};

// Send chat message
export const sendChatMessage = (deliveryId, message) => {
  if (socket) socket.emit('send-message', { deliveryId, message });
};

// Emit typing indicator
export const emitTyping = (deliveryId, isTyping) => {
  if (socket) socket.emit('typing', { deliveryId, isTyping });
};

// Listen to events
export const onDeliveryCreated   = (cb) => socket?.on('delivery-created',   cb);
export const onDeliveryAccepted  = (cb) => socket?.on('delivery-accepted',  cb);
export const onDeliveryCancelled = (cb) => socket?.on('delivery-cancelled', cb);
export const onLocationUpdated   = (cb) => socket?.on('location-updated',   cb);
export const onMessageReceived   = (cb) => socket?.on('message-received',   cb);
export const onNotification      = (cb) => socket?.on('notification',       cb);
export const onStatusChanged     = (cb) => socket?.on('status-changed',     cb);

// Remove event listeners
export const removeEventListener = (event) => {
  if (socket) socket.off(event);
};

export default {
  initializeSocket,
  getSocket,
  disconnectSocket,
  joinDeliveryRoom,
  leaveDeliveryRoom,
  sendLocationUpdate,
  sendChatMessage,
  emitTyping,
  onDeliveryCreated,
  onDeliveryAccepted,
  onDeliveryCancelled,
  onLocationUpdated,
  onMessageReceived,
  onNotification,
  onStatusChanged,
  removeEventListener,
  onConnectionStatus,
};
