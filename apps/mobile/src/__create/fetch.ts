import * as SecureStore from 'expo-secure-store';
import { fetch as expoFetch } from 'expo/fetch';
import { Platform } from 'react-native';

const originalFetch = fetch;
const AUTH_STORE_KEY = `${process.env.EXPO_PUBLIC_PROJECT_GROUP_ID || 'trukiq'}-jwt`;

const getURLFromArgs = (...args: Parameters<typeof fetch>) => {
  const [urlArg] = args;
  let url: string | null;
  if (typeof urlArg === 'string') {
    url = urlArg;
  } else if (typeof urlArg === 'object' && urlArg !== null) {
    url = urlArg.url;
  } else {
    url = null;
  }
  return url;
};

const isFirstPartyURL = (url: string) => {
  return (
    url.startsWith('/') ||
    (process.env.EXPO_PUBLIC_BASE_URL && url.startsWith(process.env.EXPO_PUBLIC_BASE_URL))
  );
};

type Params = Parameters<typeof expoFetch>;
const trukiqFetch = async function fetchWithHeaders(...args: Params) {
  const baseURL = process.env.EXPO_PUBLIC_BASE_URL;
  if (!baseURL) {
    console.warn('[TrukIQ] EXPO_PUBLIC_BASE_URL is not set — API calls will fail on native.');
    return expoFetch(...args);
  }

  const [input, init] = args;
  const url = getURLFromArgs(input, init);
  if (!url) {
    return expoFetch(input, init);
  }

  // Don't modify external (third-party) requests
  if (!isFirstPartyURL(url)) {
    return expoFetch(input, init);
  }

  // Convert relative URLs to absolute for native
  let finalInput = input;
  if (typeof input === 'string') {
    finalInput = input.startsWith('/') ? `${baseURL}${input}` : input;
  } else {
    // Request object — use original fetch
    return originalFetch(input, init);
  }

  const initHeaders = init?.headers ?? {};
  const finalHeaders = new Headers(initHeaders);

  // Set content type if not already set
  if (!finalHeaders.has('content-type') && init?.body) {
    finalHeaders.set('content-type', 'application/json');
  }

  // Add platform identifier
  finalHeaders.set('x-trukiq-platform', Platform.OS);

  // Attach JWT auth token if available
  try {
    const authData = await SecureStore.getItemAsync(AUTH_STORE_KEY);
    if (authData) {
      const auth = JSON.parse(authData);
      if (auth?.jwt) {
        finalHeaders.set('authorization', `Bearer ${auth.jwt}`);
      }
    }
  } catch {
    // Auth token unavailable — continue without it
  }

  return expoFetch(finalInput, {
    ...init,
    headers: finalHeaders,
  });
};

export default trukiqFetch;
