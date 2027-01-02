import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { leadsCsvPlugin } from './scripts/leadsCsvPlugin.mjs';

export default defineConfig({
  plugins: [react(), tailwindcss(), leadsCsvPlugin()],
});
