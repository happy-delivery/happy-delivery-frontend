import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for default marker icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Custom marker for deliveries
const deliveryIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-yellow.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

// Custom marker for user location
const userIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

// Component to update map center
const MapUpdater = ({ center }) => {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.setView([center.lat, center.lng], 13);
    }
  }, [center, map]);
  return null;
};

const DeliveryMap = ({ 
  deliveries = [], 
  userLocation,
  onDeliverySelect,
  selectedDelivery,
  partnerLocation,
  height = '500px',
}) => {
  const [mapCenter, setMapCenter] = useState(
    userLocation || 
    partnerLocation ||
    { lat: parseFloat(process.env.REACT_APP_MAP_DEFAULT_LAT) || 28.6139, 
      lng: parseFloat(process.env.REACT_APP_MAP_DEFAULT_LNG) || 77.2090 }
  );

  const [interactive, setInteractive] = useState(false);

  useEffect(() => {
    if (partnerLocation) {
      setMapCenter(partnerLocation);
    } else if (userLocation) {
      setMapCenter(userLocation);
    }
  }, [userLocation, partnerLocation]);

  const toggleInteractive = () => {
    setInteractive((prev) => !prev);
  };

  return (
    <div
      style={{ height, borderRadius: '1rem', overflow: 'hidden', position: 'relative' }}
      onDoubleClick={toggleInteractive}
    >
      <div className="absolute top-2 right-2 z-[500] px-3 py-1 rounded-full text-xs bg-white/90 shadow">
        {interactive ? 'Map active - double tap to lock' : 'Map locked - double tap to move'}
      </div>
      <MapContainer
        center={[mapCenter.lat, mapCenter.lng]}
        zoom={13}
        style={{ height: '100%', width: '100%', pointerEvents: interactive ? 'auto' : 'none' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        
        <MapUpdater center={partnerLocation || userLocation} />

        {/* User's current location */}
        {userLocation && (
          <Marker 
            position={[userLocation.lat, userLocation.lng]}
            icon={userIcon}
          >
            <Popup>
              <div>
                <p className="font-bold">Your Location</p>
              </div>
            </Popup>
          </Marker>
        )}

        {/* Partner's location during delivery */}
        {partnerLocation && partnerLocation !== userLocation && (
          <Marker 
            position={[partnerLocation.lat, partnerLocation.lng]}
            icon={userIcon}
          >
            <Popup>
              <div>
                <p className="font-bold">Delivery Partner</p>
                <p className="text-xs">Current location</p>
              </div>
            </Popup>
          </Marker>
        )}

        {/* Delivery markers */}
        {deliveries.map((delivery) => (
          <Marker
            key={delivery.id}
            position={[delivery.sourceLocation.lat, delivery.sourceLocation.lng]}
            icon={deliveryIcon}
            eventHandlers={{
              click: () => onDeliverySelect && onDeliverySelect(delivery),
            }}
          >
            <Popup>
              <div className="min-w-[200px]">
                <h3 className="font-bold mb-2">{delivery.itemName}</h3>
                <div className="space-y-1 text-sm">
                  <p><span className="font-medium">Distance:</span> {delivery.distance} km</p>
                  <p><span className="font-medium">Amount:</span> Rs. {delivery.deliveryAmount}</p>
                  <p><span className="font-medium">Time:</span> {delivery.timeLimit}</p>
                  <p className="text-xs text-gray-600 mt-2">
                    From: {delivery.sourceLocation.address}
                  </p>
                  <p className="text-xs text-gray-600">
                    To: {delivery.destinationLocation.address}
                  </p>
                </div>
                <button
                  onClick={() => onDeliverySelect && onDeliverySelect(delivery)}
                  className="w-full mt-3 bg-primary-500 text-dark px-4 py-2 rounded-lg font-medium hover:bg-primary-600 transition-colors"
                >
                  View Details
                </button>
              </div>
            </Popup>
          </Marker>
        ))}

        {/* Selected delivery route visualization */}
        {selectedDelivery && (
          <>
            <Marker
              position={[selectedDelivery.sourceLocation.lat, selectedDelivery.sourceLocation.lng]}
              icon={new L.Icon({
                iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
                shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
                iconSize: [25, 41],
                iconAnchor: [12, 41],
                popupAnchor: [1, -34],
                shadowSize: [41, 41]
              })}
            >
              <Popup>
                <div>
                  <p className="font-bold">Pickup Location</p>
                  <p className="text-xs">{selectedDelivery.sourceLocation.address}</p>
                </div>
              </Popup>
            </Marker>
            <Marker
              position={[selectedDelivery.destinationLocation.lat, selectedDelivery.destinationLocation.lng]}
              icon={new L.Icon({
                iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
                shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
                iconSize: [25, 41],
                iconAnchor: [12, 41],
                popupAnchor: [1, -34],
                shadowSize: [41, 41]
              })}
            >
              <Popup>
                <div>
                  <p className="font-bold">Delivery Location</p>
                  <p className="text-xs">{selectedDelivery.destinationLocation.address}</p>
                </div>
              </Popup>
            </Marker>
          </>
        )}
      </MapContainer>
    </div>
  );
};

export default DeliveryMap;

