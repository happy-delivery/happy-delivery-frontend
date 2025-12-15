import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import Navigation from '../components/Navigation';
import DeliveryMap from '../components/DeliveryMap';
import useGeolocation from '../hooks/useGeolocation';
import api from '../utils/api';

const DeliveryPartner = () => {
  const navigate = useNavigate();
  const { user, userData, updateUserLocation, updateUserAvailability } = useAuth();
  const { location: geoLocation, error: geoError } = useGeolocation(true);

  const [deliveries, setDeliveries] = useState([]);
  const [selectedDelivery, setSelectedDelivery] = useState(null);
  const [loading, setLoading] = useState(false);
  const [finding, setFinding] = useState(false);
  const [acceptingId, setAcceptingId] = useState(null);

  // Update user location when geolocation changes
  useEffect(() => {
    if (geoLocation && user) {
      updateUserLocation(geoLocation.lat, geoLocation.lng);
    }
  }, [geoLocation, user, updateUserLocation]);

  // Fetch nearby deliveries
  const fetchNearbyDeliveries = async () => {
    if (!geoLocation) {
      return;
    }

    setLoading(true);
    try {
      const response = await api.get('/api/deliveries/nearby', {
        params: {
          lat: geoLocation.lat,
          lng: geoLocation.lng,
          radius: 10, // 10 km radius
        },
      });

      setDeliveries(response.data.deliveries || []);
    } catch (error) {
      console.error('Error fetching deliveries:', error);
    } finally {
      setLoading(false);
    }
  };

  // Handle find deliveries button
  const handleFindDeliveries = async () => {
    setFinding(true);
    await updateUserAvailability(true);
    await fetchNearbyDeliveries();
    setFinding(false);
  };

  // Handle accept delivery
  const handleAcceptDelivery = async (delivery) => {
    if (!userData) return;

    setAcceptingId(delivery.id);
    try {
      await api.put(`/api/deliveries/${delivery.id}/accept`, {
        partnerName: userData.fullName,
        partnerPhone: userData.phone,
      });

      // Navigate to active delivery view (could be the same page with different view)
      alert('Delivery accepted! Redirecting...');
      // For now, refresh the page or update state
      await fetchNearbyDeliveries();
      setSelectedDelivery(null);
    } catch (error) {
      console.error('Error accepting delivery:', error);
      alert(error.response?.data?.error || 'Failed to accept delivery');
    } finally {
      setAcceptingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-cream">
      <Navigation />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-h1 font-bold mb-4">Deliver and Get Rewards</h1>
          <p className="text-lg text-gray-700">
            Click the Find Delivery and Start Getting rewards
          </p>
        </div>

        {/* Geolocation Error */}
        {geoError && (
          <div className="mb-6 p-4 bg-red-100 border border-red-400 text-red-700 rounded-lg">
            <p className="font-medium">Location Error:</p>
            <p>{geoError}</p>
            <p className="text-sm mt-2">
              Please enable location services to find nearby deliveries.
            </p>
          </div>
        )}

        {/* Current Location Info */}
        {geoLocation && (
          <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
            <p className="text-green-800">
              Location tracking active - Finding deliveries near you
            </p>
          </div>
        )}

        {/* Find Delivery Button */}
        <div className="mb-6 text-center">
          <button
            onClick={handleFindDeliveries}
            disabled={!geoLocation || loading || finding}
            className="btn-primary px-8 py-4 text-lg disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {finding ? 'Finding Deliveries...' : 'Find the Delivery'}
          </button>
        </div>

        {/* Delivery Count */}
        {deliveries.length > 0 && (
          <div className="mb-4 text-center">
            <p className="text-gray-700">
              Found <span className="font-bold text-primary-600">{deliveries.length}</span> deliveries nearby
            </p>
          </div>
        )}

        {/* Map */}
        <div className="bg-white rounded-3xl shadow-medium p-6 mb-6">
          <DeliveryMap
            deliveries={deliveries}
            userLocation={geoLocation}
            onDeliverySelect={setSelectedDelivery}
            selectedDelivery={selectedDelivery}
            height="600px"
          />
        </div>

        {/* Selected Delivery Details */}
        {selectedDelivery && (
          <div className="bg-white rounded-3xl shadow-medium p-6 fade-in">
            <h2 className="text-h2 font-semibold mb-4">Delivery Details</h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Item Name
                </label>
                <p className="text-lg font-semibold">{selectedDelivery.itemName}</p>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Distance
                  </label>
                  <p className="text-lg">{selectedDelivery.distance} km</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Payment
                  </label>
                  <p className="text-lg font-semibold text-primary-600">
                    Rs. {selectedDelivery.deliveryAmount}
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Time Limit
                </label>
                <p className="text-lg">{selectedDelivery.timeLimit}</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Pickup Location
                </label>
                <p className="text-sm text-gray-600">
                  {selectedDelivery.sourceLocation.address}
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Delivery Location
                </label>
                <p className="text-sm text-gray-600">
                  {selectedDelivery.destinationLocation.address}
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Sender Contact
                </label>
                <p className="text-lg">{selectedDelivery.senderPhone}</p>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-4 pt-4">
                <button
                  onClick={() => handleAcceptDelivery(selectedDelivery)}
                  disabled={acceptingId === selectedDelivery.id}
                  className="flex-1 btn-primary py-3 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {acceptingId === selectedDelivery.id ? 'Accepting...' : 'Accept Delivery'}
                </button>
                <button
                  onClick={() => setSelectedDelivery(null)}
                  className="flex-1 btn-outline py-3"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* No Deliveries Message */}
        {!loading && deliveries.length === 0 && geoLocation && (
          <div className="bg-white rounded-3xl shadow-medium p-8 text-center">
            <svg
              className="w-16 h-16 mx-auto text-gray-400 mb-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <h3 className="text-h3 font-semibold mb-2">No deliveries found nearby</h3>
            <p className="text-gray-600 mb-4">
              There are no active delivery requests in your area right now.
            </p>
            <button
              onClick={fetchNearbyDeliveries}
              className="btn-secondary px-6 py-2"
            >
              Refresh
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default DeliveryPartner;

