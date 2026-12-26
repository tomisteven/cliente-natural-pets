import axios from 'axios';

const IS_DEV = import.meta.env.DEV;
const PRODUCTION_API_URL = 'https://servidor-natural-pet.vercel.app/api';

const api = axios.create({
    // Prioridad: variable de entorno > backend local en desarrollo > producción
    baseURL: import.meta.env.VITE_API_URL || (IS_DEV ? 'http://localhost:5000/api' : PRODUCTION_API_URL),
    headers: {
        'Content-Type': 'application/json',
    },
});

// Interceptor para agregar el token a las peticiones
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

export default api;
