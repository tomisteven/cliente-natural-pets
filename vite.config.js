import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

const DEFAULT_SITE_URL = 'https://cliente-natural-pets.netlify.app';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, process.cwd(), '');
    const siteUrl = (env.VITE_SITE_URL || DEFAULT_SITE_URL).replace(/\/+$/, '');

    return {
        plugins: [
            react(),
            {
                // Reemplaza las URLs absolutas del HTML estático (SEO) por el dominio configurado
                name: 'natural-pet-seo-site-url',
                transformIndexHtml(html) {
                    return html.replaceAll(DEFAULT_SITE_URL, siteUrl);
                }
            }
        ],
        server: {
            port: 3000,
            proxy: {
                '/api': {
                    target: 'http://localhost:5000',
                    changeOrigin: true,
                },
            },
        },
    };
});
