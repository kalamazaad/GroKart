import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const targetBackend = (env.VITE_API_BASE || 'http://localhost:8080').trim().replace(/\/+$/, '');

  return {
    plugins: [react()],
    server: {
      port: 5173,
      proxy: {
        '/auth': {
          target: targetBackend,
          changeOrigin: true,
          secure: false,
        },
        '/products': {
          target: targetBackend,
          changeOrigin: true,
          secure: false,
        },
        '/cart': {
          target: targetBackend,
          changeOrigin: true,
          secure: false,
        },
        '/orders': {
          target: targetBackend,
          changeOrigin: true,
          secure: false,
        },
        '/inventory': {
          target: targetBackend,
          changeOrigin: true,
          secure: false,
        },
        '/notifications': {
          target: targetBackend,
          changeOrigin: true,
          secure: false,
        },
        '/users': {
          target: targetBackend,
          changeOrigin: true,
          secure: false,
        },
      },
    },
  };
});
