import axios from 'axios';

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api/v1',
  timeout: 30000,
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const serverMessage = error?.response?.data?.message;
    const message =
      serverMessage || error?.message || 'An unexpected network error occurred.';
    const enhancedError = new Error(message);
    enhancedError.status = error?.response?.status;
    enhancedError.details = error?.response?.data?.details || null;
    return Promise.reject(enhancedError);
  }
);
