import { useState, useEffect, useRef } from 'react';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { db } from '../utils/firebase';
import { useAuth } from '../contexts/AuthContext';
import {
  initializeSocket,
  joinDeliveryRoom,
  leaveDeliveryRoom,
  sendChatMessage,
  onMessageReceived,
  removeEventListener,
} from '../utils/socket';

const ChatInterface = ({ deliveryId, onClose }) => {
  const { user, userData } = useAuth();
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [pinnedAmount, setPinnedAmount] = useState(null);
  const [tempAmount, setTempAmount] = useState('');
  const messagesEndRef = useRef(null);

  // Scroll to bottom of messages
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Initial load of chat messages
  useEffect(() => {
    if (!deliveryId) return;

    const fetchChat = async () => {
      try {
        const chatRef = doc(db, 'chats', deliveryId);
        const chatSnap = await getDoc(chatRef);
        if (chatSnap.exists()) {
          const chatData = chatSnap.data();
          setMessages(chatData.messages || []);
          if (chatData.amountConfirmed && chatData.pinnedAmount) {
            setPinnedAmount({
              amount: chatData.pinnedAmount,
              confirmed: true,
            });
          } else if (chatData.pinnedAmount && !chatData.amountConfirmed) {
            setPinnedAmount({
              amount: chatData.pinnedAmount,
              confirmed: false,
              pinnedBy: chatData.pinnedBy,
            });
          }
        }
      } catch (error) {
        console.error('Error loading chat:', error);
      }
    };

    fetchChat();
  }, [deliveryId]);

  // Socket.io real-time updates
  useEffect(() => {
    if (!deliveryId || !user) return;

    let initialized = false;

    const setupSocket = async () => {
      const socket = await initializeSocket();
      if (!socket) return;

      initialized = true;
      joinDeliveryRoom(deliveryId);

      onMessageReceived(({ deliveryId: incomingId, message }) => {
        if (incomingId === deliveryId) {
          setMessages((prev) => [...prev, message]);
        }
      });
    };

    setupSocket();

    return () => {
      if (initialized) {
        leaveDeliveryRoom(deliveryId);
        removeEventListener('message-received');
      }
    };
  }, [deliveryId, user]);

  // Send message
  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || sending) return;

    setSending(true);
    try {
      const text = newMessage.trim();

      // Optimistic update
      const optimisticMessage = {
        id: Date.now().toString(),
        senderId: user.uid,
        senderName: userData.fullName,
        text,
        timestamp: Date.now(),
        type: 'user',
      };

      setMessages((prev) => [...prev, optimisticMessage]);
      setNewMessage('');

      // Send via socket (server will persist to Firestore and broadcast)
      sendChatMessage(deliveryId, {
        senderName: userData.fullName,
        text,
      });
    } catch (error) {
      console.error('Error sending message:', error);
      alert('Failed to send message');
    } finally {
      setSending(false);
    }
  };

  // Pin amount
  const handlePinAmount = async () => {
    if (!tempAmount || parseFloat(tempAmount) <= 0) {
      alert('Please enter a valid amount');
      return;
    }

    try {
      const chatRef = doc(db, 'chats', deliveryId);
      
      await updateDoc(chatRef, {
        pinnedAmount: parseFloat(tempAmount),
        pinnedBy: user.uid,
        pinnedAt: new Date(),
        amountConfirmed: false,
      });

      // Add system message
      const message = {
        id: Date.now().toString(),
        senderId: 'system',
        senderName: 'System',
        text: `${userData.fullName} pinned amount: Rs. ${tempAmount}`,
        timestamp: new Date(),
        type: 'system',
      };

      await updateDoc(chatRef, {
        messages: arrayUnion(message),
      });

      setTempAmount('');
    } catch (error) {
      console.error('Error pinning amount:', error);
      alert('Failed to pin amount');
    }
  };

  // Confirm pinned amount
  const handleConfirmAmount = async () => {
    try {
      const chatRef = doc(db, 'chats', deliveryId);
      
      await updateDoc(chatRef, {
        amountConfirmed: true,
      });

      // Update delivery agreed amount
      const deliveryRef = doc(db, 'deliveries', deliveryId);
      await updateDoc(deliveryRef, {
        agreedAmount: pinnedAmount.amount,
      });

      // Add system message
      const message = {
        id: Date.now().toString(),
        senderId: 'system',
        senderName: 'System',
        text: `Final agreed amount: Rs. ${pinnedAmount.amount}`,
        timestamp: new Date(),
        type: 'system',
      };

      await updateDoc(chatRef, {
        messages: arrayUnion(message),
      });
    } catch (error) {
      console.error('Error confirming amount:', error);
      alert('Failed to confirm amount');
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-medium p-6">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-h3 font-semibold">Chat</h3>
        {onClose && (
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      {/* Messages */}
      <div className="h-96 overflow-y-auto mb-4 space-y-3 p-4 bg-gray-50 rounded-lg">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`${
              message.type === 'system'
                ? 'message-system'
                : message.senderId === user.uid
                ? 'message-sent'
                : 'message-received'
            }`}
          >
            {message.type !== 'system' && (
              <p className="text-xs opacity-75 mb-1">{message.senderName}</p>
            )}
            <p>{message.text}</p>
            <p className="text-xs opacity-60 mt-1">
              {new Date(message.timestamp?.seconds * 1000 || message.timestamp).toLocaleTimeString()}
            </p>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Pinned Amount Display */}
      {pinnedAmount && (
        <div className={`mb-4 p-3 rounded-lg ${pinnedAmount.confirmed ? 'bg-green-50 border-green-200' : 'bg-yellow-50 border-yellow-200'} border`}>
          <p className="font-semibold">
            {pinnedAmount.confirmed ? 'Final Agreed Amount:' : 'Proposed Amount:'}
            <span className="text-lg ml-2">Rs. {pinnedAmount.amount}</span>
          </p>
          {!pinnedAmount.confirmed && pinnedAmount.pinnedBy !== user.uid && (
            <button
              onClick={handleConfirmAmount}
              className="mt-2 btn-primary px-4 py-1 text-sm"
            >
              Confirm Amount
            </button>
          )}
        </div>
      )}

      {/* Pin Amount Section */}
      {!pinnedAmount?.confirmed && (
        <div className="mb-4 flex gap-2">
          <input
            type="number"
            value={tempAmount}
            onChange={(e) => setTempAmount(e.target.value)}
            placeholder="Enter amount"
            className="input-field flex-1"
            min="0"
            step="0.01"
          />
          <button
            onClick={handlePinAmount}
            className="btn-secondary px-4 py-2 whitespace-nowrap"
          >
            Pin Amount
          </button>
        </div>
      )}

      {/* Message Input */}
      <form onSubmit={handleSendMessage} className="flex gap-2">
        <input
          type="text"
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          placeholder="Type a message..."
          className="input-field flex-1"
          disabled={sending}
        />
        <button
          type="submit"
          disabled={!newMessage.trim() || sending}
          className="btn-primary px-6 py-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {sending ? 'Sending...' : 'Send'}
        </button>
      </form>
    </div>
  );
};

export default ChatInterface;

