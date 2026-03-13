import { useState, useCallback } from 'react';

interface GeolocationState {
  latitude: number | null;
  longitude: number | null;
  accuracy: number | null;
  address: string;
  loading: boolean;
  error: string | null;
}

interface UseGeolocationReturn {
  location: GeolocationState;
  getCurrentPosition: () => Promise<{ latitude: number; longitude: number; address: string } | null>;
  clearError: () => void;
}

// Reverse geocoding menggunakan OpenStreetMap Nominatim
const getAddressFromCoords = async (lat: number, lng: number): Promise<string> => {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`,
      { headers: { 'Accept-Language': 'id' } }
    );
    const data = await response.json();
    return data.display_name || 'Lokasi tidak diketahui';
  } catch (error) {
    return 'Gagal mendapatkan alamat';
  }
};

export const useGeolocation = (): UseGeolocationReturn => {
  const [location, setLocation] = useState<GeolocationState>({
    latitude: null,
    longitude: null,
    accuracy: null,
    address: '',
    loading: false,
    error: null,
  });

  const getCurrentPosition = useCallback(async (): Promise<{ latitude: number; longitude: number; address: string } | null> => {
    if (!navigator.geolocation) {
      setLocation(prev => ({ ...prev, error: 'Geolocation tidak didukung browser ini' }));
      return null;
    }

    setLocation(prev => ({ ...prev, loading: true, error: null }));

    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0,
        });
      });

      const { latitude, longitude, accuracy } = position.coords;
      
      // Get address
      const address = await getAddressFromCoords(latitude, longitude);

      setLocation({
        latitude,
        longitude,
        accuracy,
        address,
        loading: false,
        error: null,
      });

      return { latitude, longitude, address };
    } catch (error) {
      let errorMessage = 'Gagal mendapatkan lokasi';
      
      if (error instanceof GeolocationPositionError) {
        switch (error.code) {
          case error.PERMISSION_DENIED:
            errorMessage = 'Izin lokasi ditolak. Mohon izinkan akses lokasi.';
            break;
          case error.POSITION_UNAVAILABLE:
            errorMessage = 'Informasi lokasi tidak tersedia.';
            break;
          case error.TIMEOUT:
            errorMessage = 'Waktu permintaan lokasi habis.';
            break;
        }
      }

      setLocation(prev => ({
        ...prev,
        loading: false,
        error: errorMessage,
      }));

      return null;
    }
  }, []);

  const clearError = useCallback(() => {
    setLocation(prev => ({ ...prev, error: null }));
  }, []);

  return {
    location,
    getCurrentPosition,
    clearError,
  };
};

export default useGeolocation;
