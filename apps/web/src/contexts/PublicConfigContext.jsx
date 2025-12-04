import { createContext, useContext, useEffect, useState } from 'react';

const PublicConfigContext = createContext({
  googleMapsApiKey: '',
  isLoading: true,
});

export function PublicConfigProvider({ children }) {
  const [config, setConfig] = useState({
    googleMapsApiKey: '',
    isLoading: true,
  });

  useEffect(() => {
    // First check if it's available via process.env (build-time injection)
    const buildTimeKey = typeof process !== 'undefined'
      ? process.env?.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY
      : '';

    if (buildTimeKey) {
      setConfig({
        googleMapsApiKey: buildTimeKey,
        isLoading: false,
      });
      return;
    }

    // Otherwise fetch from runtime API
    fetch('/api/config/public')
      .then((res) => res.json())
      .then((data) => {
        setConfig({
          googleMapsApiKey: data.googleMapsApiKey || '',
          isLoading: false,
        });
      })
      .catch((err) => {
        console.error('Failed to load public config:', err);
        setConfig({
          googleMapsApiKey: '',
          isLoading: false,
        });
      });
  }, []);

  return (
    <PublicConfigContext.Provider value={config}>
      {children}
    </PublicConfigContext.Provider>
  );
}

export function usePublicConfig() {
  return useContext(PublicConfigContext);
}

export function useGoogleMapsApiKey() {
  const { googleMapsApiKey, isLoading } = usePublicConfig();
  return { apiKey: googleMapsApiKey, isLoading };
}
