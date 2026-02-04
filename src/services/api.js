// src/services/api.js
import Constants from 'expo-constants';
import { Platform } from 'react-native';

const getBackendUrl = () => {
    let url = process.env.EXPO_PUBLIC_BACKEND_URL || 'http://localhost:5000';

    // If using localhost, convert for devices/emulators
    if (url.includes('localhost') || url.includes('127.0.0.1')) {

        // ✅ get Expo dev server IP (works on physical devices)
        const hostUri =
            Constants.expoConfig?.hostUri ||
            Constants.manifest2?.extra?.expoGo?.debuggerHost;

        if (hostUri) {
            const ip = hostUri.split(':')[0];
            url = url.replace(/localhost|127\.0\.0\.1/, ip);
        }

        // ✅ Android emulator special loopback
        else if (Platform.OS === 'android') {
            url = url.replace(/localhost|127\.0\.0\.1/, '10.0.2.2');
        }
    }

    return url.replace(/\/$/, '');
};

const BASE_URL = getBackendUrl();

const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
};

const handleResponse = async (res) => {
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
        if (res.status === 410) {
            throw new Error(data.message || 'Secret has expired or reached view limit.');
        }
        if (res.status === 404) {
            throw new Error(data.message || 'Secret not found.');
        }
        throw new Error(data.message || 'Request failed');
    }

    return data;
};

const request = (path, body) =>
    fetch(`${BASE_URL}${path}`, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
    }).then(handleResponse);

export const signup = (data) =>
    request('/api/auth/signup', data);

export const login = (data) =>
    request('/api/auth/login', data);

export const createSecret = (data) =>
    request('/api/secret/create', data);

export const revealSecret = (id, data) =>
    request(`/api/secret/reveal/${id}`, data);

export const revealSecretFromFile = (data) =>
    request('/api/secret/reveal-file', data);
