// src/config/api.config.ts

// Get the API URL from environment variables or use the default
const API_URL = import.meta.env.VITE_API_URL || 'https://nurseon-backend.onrender.com';

export const API_BASE_URL = API_URL;

// Helper to get user UID
export const getUserId = (): string => {
  return localStorage.getItem('user_uid') || 'mock_user_id';
};

// Generic fetch wrapper with error handling
export const apiFetch = async (endpoint: string, options: RequestInit = {}) => {
  const url = `${API_BASE_URL}${endpoint}`;
  const defaultHeaders = {
    'Content-Type': 'application/json',
  };

  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        ...defaultHeaders,
        ...options.headers,
      },
    });

    // Handle non-JSON responses
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || `HTTP ${response.status}`);
      }
      return data;
    } else {
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      return await response.text();
    }
  } catch (error) {
    console.error(`API Error [${endpoint}]:`, error);
    throw error;
  }
};

// Debug: Log the API URL
console.log('API_BASE_URL:', API_BASE_URL);