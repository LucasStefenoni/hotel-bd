import { defineConfig, loadEnv } from 'vite';
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', 'HOTEL_');
  const target = env.HOTEL_API_TARGET || 'http://127.0.0.1:8000';
  const proxy = {
    '/api': { target, changeOrigin: true, rewrite: (path: string) => path.replace(/^\/api/, '') },
    '/openapi.json': { target, changeOrigin: true },
  };
  return { server: { proxy }, preview: { proxy } };
});
