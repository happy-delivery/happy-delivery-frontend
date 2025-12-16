import { useState, useEffect } from 'react';

const useGeolocation = (watch = false, options = {}) => {
  const [location, setLocation] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser');
      setLoading(false);
      return;
    }

    const handleSuccess = (position) => {
      setLocation({
        lat: position.coords.latitude,
        lng: position.coords.longitude,
        accuracy: position.coords.accuracy,
      });
      setError(null);
      setLoading(false);
    };

    const handleError = (err) => {
      console.error('Geolocation error:', err);
      setLoading(false);
      
      switch (err.code) {
        case err.PERMISSION_DENIED:
          setError('Location permission denied. Please enable location access in your browser settings.');
          break;
        case err.POSITION_UNAVAILABLE:
          setError('Location information unavailable. Please check your GPS/network connection.');
          break;
        case err.TIMEOUT:
          setError('Location request timed out. Retrying with network location...');
          // Retry with network-based location (faster)
          navigator.geolocation.getCurrentPosition(
            handleSuccess,
            (retryErr) => {
              console.error('Retry geolocation error:', retryErr);
              setError('Unable to get your location. Please check your browser settings and try again.');
              setLoading(false);
            },
            {
              enableHighAccuracy: false,
              timeout: 10000,
              maximumAge: 5000,
            }
          );
          break;
        default:
          setError('An error occurred while retrieving location.');
      }
    };

    // Use network-based location (WiFi/cellular) - much faster than GPS
    const geoOptions = {
      enableHighAccuracy: false, // Use network location (WiFi/cell towers) - faster
      timeout: 10000, // 10 seconds should be enough for network location
      maximumAge: 5000, // Use cached position for 5 seconds
      ...options,
    };

    setLoading(true);

    if (watch) {
      // For continuous tracking, use network location to save battery
      const watchOptions = {
        enableHighAccuracy: false,
        timeout: 10000,
        maximumAge: 30000,
        ...options,
      };
      
      const watchId = navigator.geolocation.watchPosition(
        handleSuccess,
        handleError,
        watchOptions
      );

      return () => {
        navigator.geolocation.clearWatch(watchId);
      };
    } else {
      // For single location request, use fast network location
      navigator.geolocation.getCurrentPosition(
        handleSuccess,
        handleError,
        geoOptions
      );
    }
  }, [watch, options]);

  return { location, error, loading };
};

export default useGeolocation;
