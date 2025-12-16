import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../utils/firebase';
import { useAuth } from '../contexts/AuthContext';
import Navigation from '../components/Navigation';
import DeliveryMap from '../components/DeliveryMap';
import ChatInterface from '../components/ChatInterface';

const Sender = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const deliveryId = searchParams.get('deliveryId');
  const { user } = useAuth();

  const [delivery, setDelivery] = useState(null);
  const [partnerLocation, setPartnerLocation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(false);

  // Fetch delivery data (polling instead of real-time to save quota)
  useEffect(() => {
    if (!deliveryId) {
      navigate('/');
      return;
    }

    const fetchDelivery = async () => {
      const deliveryRef = doc(db, 'deliveries', deliveryId);
      const docSnap = await getDoc(deliveryRef);
      
      if (docSnap.exists()) {
        const deliveryData = { id: docSnap.id, ...docSnap.data() };
        setDelivery(deliveryData);
        setLoading(false);

        // Check authorization
        if (deliveryData.senderId !== user?.uid) {
          alert('Unauthorized access');
          navigate('/');
        }
      } else {
        alert('Delivery not found');
        navigate('/');
      }
    };

    fetchDelivery();
    
    // Poll every 20 seconds (reduced to save battery)
    const interval = setInterval(() => {
      // Only poll if page is visible
      if (!document.hidden) fetchDelivery();
    }, 20000);
    
    // Check immediately when page becomes visible
    const handleVisibilityChange = () => {
      if (!document.hidden) fetchDelivery();
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [deliveryId, user, navigate]);

  // Handle item verification
  const handleVerifyItem = async (accepted) => {
    if (!delivery) return;

    setVerifying(true);
    try {
      const deliveryRef = doc(db, 'deliveries', deliveryId);
      
      if (accepted) {
        await updateDoc(deliveryRef, {
          status: 'verified',
          verifiedAt: new Date(),
        });
        alert('Item verified! Delivery partner is now heading to destination.');
      } else {
        // Handle rejection
        alert('Item verification rejected. Please contact the delivery partner.');
        await updateDoc(deliveryRef, {
          status: 'accepted', // Keep at accepted, waiting for partner to re-upload
        });
      }
    } catch (error) {
      console.error('Error verifying item:', error);
      alert('Failed to verify item');
    } finally {
      setVerifying(false);
    }
  };

  // Handle delivery confirmation
  const handleConfirmDelivery = async () => {
    if (!delivery) return;

    try {
      const deliveryRef = doc(db, 'deliveries', deliveryId);
      await updateDoc(deliveryRef, {
        status: 'completed',
        completedAt: new Date(),
      });

      // Navigate to completion screen
      navigate(`/completion?deliveryId=${deliveryId}`);
    } catch (error) {
      console.error('Error confirming delivery:', error);
      alert('Failed to confirm delivery');
    }
  };

  // Handle dispute
  const handleDispute = async () => {
    if (!delivery) return;

    const confirmed = window.confirm(
      'Are you sure the item was not delivered? This will open a dispute.'
    );

    if (!confirmed) return;

    try {
      const deliveryRef = doc(db, 'deliveries', deliveryId);
      await updateDoc(deliveryRef, {
        status: 'disputed',
      });

      alert('Dispute opened. Please resolve via chat or contact support.');
    } catch (error) {
      console.error('Error opening dispute:', error);
      alert('Failed to open dispute');
    }
  };

  // Handle cancellation
  const handleCancel = async () => {
    if (!delivery) return;

    let message = '';
    let buttonText = '';

    if (delivery.status === 'pending') {
      message = 'Are you sure you want to cancel this delivery request?';
      buttonText = 'Yes, Cancel';
    } else if (delivery.status === 'accepted') {
      message = 'Delivery partner is on the way. Cancel anyway? You may need to negotiate cancellation charges in chat.';
      buttonText = 'Yes, Cancel';
    } else if (delivery.status === 'verified' || delivery.status === 'in_transit') {
      message = 'Item verification is complete. Emergency cancellation may cause disputes. Continue?';
      buttonText = 'Emergency Cancel';
    } else {
      alert('Delivery cannot be cancelled in current status');
      return;
    }

    const confirmed = window.confirm(message);
    if (!confirmed) return;

    try {
      const deliveryRef = doc(db, 'deliveries', deliveryId);
      await updateDoc(deliveryRef, {
        status: 'cancelled',
        cancelledBy: user.uid,
        cancelledAt: new Date(),
        cancellationReason: 'Cancelled by sender',
      });

      alert('Delivery cancelled successfully');
      navigate('/');
    } catch (error) {
      console.error('Error cancelling delivery:', error);
      alert('Failed to cancel delivery');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  if (!delivery) {
    return null;
  }

  const getStatusColor = (status) => {
    const colors = {
      pending: 'status-pending',
      accepted: 'status-accepted',
      verified: 'status-verified',
      in_transit: 'status-in-transit',
      delivered: 'status-delivered',
      completed: 'status-completed',
      cancelled: 'status-cancelled',
      disputed: 'status-disputed',
    };
    return colors[status] || 'bg-gray-200';
  };

  const getStatusText = (status) => {
    const texts = {
      pending: 'Waiting for delivery partner',
      accepted: 'Partner on the way to pickup',
      verified: 'Delivery in progress',
      in_transit: 'Delivery in progress',
      delivered: 'Awaiting confirmation',
      completed: 'Completed',
      cancelled: 'Cancelled',
      disputed: 'Disputed',
    };
    return texts[status] || status;
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-cream">
      <Navigation />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Status Bar */}
        <div className={`${getStatusColor(delivery.status)} px-6 py-4 rounded-lg mb-6 text-center`}>
          <p className="font-semibold text-lg">{getStatusText(delivery.status)}</p>
        </div>

        {/* Delivery Info */}
        <div className="bg-white rounded-3xl shadow-medium p-6 mb-6">
          <h2 className="text-h2 font-semibold mb-4">Delivery Information</h2>
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Item</label>
              <p className="text-lg">{delivery.itemName}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Amount</label>
              <p className="text-lg font-semibold text-primary-600">
                Rs. {delivery.agreedAmount || delivery.deliveryAmount}
              </p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Distance</label>
              <p className="text-lg">{delivery.distance} km</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Time Limit</label>
              <p className="text-lg">{delivery.timeLimit}</p>
            </div>
          </div>

          {delivery.deliveryPartnerId && (
            <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg">
              <p className="font-medium text-green-800">
                Delivery Partner: {delivery.partnerName}
              </p>
              <p className="text-sm text-green-700">Contact: {delivery.partnerPhone}</p>
            </div>
          )}
        </div>

        {/* Map */}
        <div className="bg-white rounded-3xl shadow-medium p-6 mb-6">
          <h3 className="text-h3 font-semibold mb-4">Tracking</h3>
          <DeliveryMap
            deliveries={[]}
            userLocation={delivery.destinationLocation}
            partnerLocation={partnerLocation}
            selectedDelivery={delivery}
            height="400px"
          />
        </div>

        {/* Item Verification */}
        {delivery.status === 'accepted' && delivery.itemPhotoUrl && (
          <div className="bg-white rounded-3xl shadow-medium p-6 mb-6 fade-in">
            <h3 className="text-h3 font-semibold mb-4">Item Verification</h3>
            <p className="text-gray-700 mb-4">
              Please verify this is the correct item:
            </p>
            <img
              src={delivery.itemPhotoUrl}
              alt="Item"
              className="w-full max-w-md mx-auto rounded-lg mb-4"
            />
            <div className="flex gap-4 justify-center">
              <button
                onClick={() => handleVerifyItem(true)}
                disabled={verifying}
                className="btn-primary px-8 py-3 disabled:opacity-50"
              >
                {verifying ? 'Verifying...' : 'Accept'}
              </button>
              <button
                onClick={() => handleVerifyItem(false)}
                disabled={verifying}
                className="btn-outline px-8 py-3 disabled:opacity-50"
              >
                Reject
              </button>
            </div>
          </div>
        )}

        {/* Delivery Confirmation */}
        {delivery.status === 'delivered' && delivery.deliveryPhotoUrl && (
          <div className="bg-white rounded-3xl shadow-medium p-6 mb-6 fade-in">
            <h3 className="text-h3 font-semibold mb-4">Delivery Confirmation</h3>
            <p className="text-gray-700 mb-4">
              Delivery proof:
            </p>
            <img
              src={delivery.deliveryPhotoUrl}
              alt="Delivery Proof"
              className="w-full max-w-md mx-auto rounded-lg mb-4"
            />
            <div className="flex gap-4 justify-center">
              <button
                onClick={handleConfirmDelivery}
                className="btn-primary px-8 py-3"
              >
                Confirm Received
              </button>
              <button
                onClick={handleDispute}
                className="btn-outline px-8 py-3"
              >
                Item Not Received
              </button>
            </div>
          </div>
        )}

        {/* Chat Section */}
        {delivery.status !== 'pending' && delivery.status !== 'cancelled' && (
          <div className="mb-6">
            <ChatInterface deliveryId={deliveryId} />
          </div>
        )}

        {/* Cancel Button */}
        {!['completed', 'cancelled'].includes(delivery.status) && (
          <div className="text-center">
            <button
              onClick={handleCancel}
              className="btn-outline px-8 py-3 text-red-600 border-red-600 hover:bg-red-50"
            >
              {delivery.status === 'verified' || delivery.status === 'in_transit'
                ? 'Emergency Cancel'
                : 'Cancel Delivery'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Sender;

