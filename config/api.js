const RAW_BASE_URL =
    import.meta.env.VITE_API_BASE_URL || 'http://localhost:5050/api';

export const API_BASE_URL = RAW_BASE_URL.replace(/\/+$/, '');