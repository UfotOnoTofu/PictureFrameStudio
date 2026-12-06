import { defineConfig, loadEnv } from 'vite';
import { paintEmailMiddleware } from './server/paintEmail.ts';

export default defineConfig(({ mode }) => ({
  plugins: [{
    name: 'paint-chip-email',
    configureServer(server) {
      server.middlewares.use(paintEmailMiddleware(() => loadEnv(mode, server.config.root, '')));
    },
    configurePreviewServer(server) {
      server.middlewares.use(paintEmailMiddleware(() => loadEnv(mode, server.config.root, '')));
    },
  }],
}));
