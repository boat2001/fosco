import Constants from 'expo-constants';

const inferDevBase = () => {
  const hostUri = Constants.expoConfig?.hostUri || Constants.manifest?.debuggerHost;
  if (hostUri) {
    const host = hostUri.split(':')[0];
    if (host) return `http://${host}:4000/api`;
  }
  return 'http://localhost:4000/api';
};

const rawBase = process.env.EXPO_PUBLIC_API_BASE_URL || inferDevBase();
const normalized = rawBase.replace(/\/$/, '');

export const API_BASE_URL = normalized.endsWith('/api')
  ? normalized
  : `${normalized}/api`;
