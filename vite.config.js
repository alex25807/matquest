import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: '/matquest/',
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
  server: {
    host: "0.0.0.0",
    port: 3000,
    strictPort: true,
    hmr: {
      port: 3000,
    },
    proxy: {
      '/yandex-api': {
        target: 'https://llm.api.cloud.yandex.net',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/yandex-api/, ''),
      },
      '/yandex-tts': {
        target: 'https://tts.api.cloud.yandex.net',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/yandex-tts/, ''),
      },
    },
  },
  preview: {
    proxy: {
      '/yandex-api': {
        target: 'https://llm.api.cloud.yandex.net',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/yandex-api/, ''),
      },
      '/yandex-tts': {
        target: 'https://tts.api.cloud.yandex.net',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/yandex-tts/, ''),
      },
    },
  },
});
