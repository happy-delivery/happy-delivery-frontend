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
          setError('Location request timed out. Please ensure GPS is enabled and try again.');
          break;
        default:
          setError('An error occurred while retrieving location.');
      }
    };

    const geoOptions = {
      enableHighAccuracy: true, // Need accurate location initially
      timeout: 20000, // 20 seconds timeout (more reasonable for initial load)
      maximumAge: 10000, // Use cached position for 10 seconds
      ...options,
    };

    setLoading(true);

    if (watch) {
      // For continuous tracking, use less accurate but battery-friendly settings
      const watchOptions = {
        enableHighAccuracy: false, // Save battery for continuous tracking
        timeout: 15000,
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
      // For single location request, get accurate position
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
