import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  server: { host: "127.0.0.1", port: 5198, strictPort: true },
  preview: { host: "127.0.0.1", port: 5199, strictPort: true },
  plugins: [react(), tailwindcss()],
});
