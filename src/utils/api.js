import axios from 'axios';
import { supabase } from './supabase';

// Create axios instance with base URL
const api = axios.create({
  baseURL: process.env.REACT_APP_BACKEND_URL || 'http://localhost:5000',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor: attach the current user's JWT to every request
api.interceptors.request.use(
  async (config) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.access_token) {
      config.headers.Authorization = `Bearer ${session.access_token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

const MAX_RETRIES = 3;
const RETRY_BASE_DELAY_MS = 1000;

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Response interceptor: retry transient failures with exponential backoff.
// Only retries on network errors or 5xx responses — never on 4xx (client errors).
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config;

    const isNetworkError = !error.response;
    const isServerError = error.response && error.response.status >= 500;
    const retryCount = config._retryCount || 0;

    if ((isNetworkError || isServerError) && retryCount < MAX_RETRIES) {
      config._retryCount = retryCount + 1;
      const delay = RETRY_BASE_DELAY_MS * Math.pow(2, retryCount);
      await sleep(delay);
      return api(config);
    }

    if (error.response) {
      console.error('API Error:', error.response.status, error.response.data);
    } else if (error.request) {
      console.error('Network Error: no response received');
    } else {
      console.error('Request Error:', error.message);
    }

    return Promise.reject(error);
  }
);

export default api;
