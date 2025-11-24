import axios from 'axios';

const API_URL = import.meta.env.VITE_REACT_PUBLIC_API_URL;

const baseURL = API_URL?.endsWith('/api') ? API_URL : `${API_URL}/api`;
const apiClient = axios.create({
  baseURL: baseURL,
});

// try to refresh if token expired
let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((data) => {
    if (error) {
      data.reject(error);
    } else {
      data.resolve(token);
    }
  });
  
  failedQueue = [];
};

// add token to headers
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle token refresh
apiClient.interceptors.response.use(
  (response) => {
    return response;
  },
  async (error) => {
    const originalRequest = error.config;

    // Check if error is due to authentication
    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        // If already refreshing, queue this request
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then(token => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return apiClient(originalRequest);
          })
          .catch(err => {
            return Promise.reject(err);
          });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      const refreshToken = localStorage.getItem('refreshToken');

      if (!refreshToken) {
        // redirect to login if nor refresh token in local storage
        processQueue(error, null);
        isRefreshing = false;
        localStorage.removeItem('token');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('userRole');
        window.location.href = '/login';
        return Promise.reject(error);
      }

      try {
        const refreshURL = API_URL?.endsWith('/api') 
          ? `${API_URL}/auth/refresh-token` 
          : `${API_URL}/api/auth/refresh-token`;
        const response = await axios.post(
          refreshURL,
          { refresh_token: refreshToken },
          { headers: { 'Content-Type': 'application/json' } }
        );

        const { access_token, refresh_token: newRefreshToken } = response.data;

        // Update tokens in localStorage
        localStorage.setItem('token', access_token);
        localStorage.setItem('refreshToken', newRefreshToken);

        originalRequest.headers.Authorization = `Bearer ${access_token}`;

        processQueue(null, access_token);
        isRefreshing = false;

        return apiClient(originalRequest);
      } catch (refreshError) {
        // ın case it failed Totally without backup
        processQueue(refreshError, null);
        isRefreshing = false;
        localStorage.removeItem('token');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('userRole');
        window.location.href = '/login';
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default apiClient;

export const fetchVehicles = () => {
  return apiClient.get('/vehicle');
};

export const fetchVehicleById = (vehicleId) => {
  return apiClient.get(`/vehicle/${vehicleId}`);
};