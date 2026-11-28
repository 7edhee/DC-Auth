import path from 'node:path';
import express from 'express';
import { createApiApp } from './server/createApp.ts';

const PORT = Number(process.env.PORT) || 3000;
const app = createApiApp();

// Map clean extensionless URLs to their dedicated root HTML files
const rootHtmlAliases: Record<string, string> = {
  '/': '/index.html',
  '/linked-roles': '/linked-roles.html',
  '/linked-roles/': '/linked-roles.html',
  '/interactions': '/interactions.html',
  '/interactions/': '/interactions.html',
  '/terms': '/terms.html',
  '/terms/': '/terms.html',
  '/privacy': '/privacy.html',
  '/privacy/': '/privacy.html',
};

async function startServer(): Promise<void> {
  if (process.env.NODE_ENV !== 'production') {
    app.use((req, _res, next) => {
      if (req.method === 'GET' && rootHtmlAliases[req.path]) {
        const queryIdx = req.url.indexOf('?');
        const query = queryIdx >= 0 ? req.url.slice(queryIdx) : '';
        req.url = `${rootHtmlAliases[req.path]}${query}`;
      }
      next();
    });
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'mpa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res) => {
      const target = rootHtmlAliases[req.path];
      if (target) {
        res.sendFile(path.join(distDir, target.slice(1)));
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Discord Bot Portal server listening on http://0.0.0.0:${PORT}`);
  });
}

if (!process.env.VERCEL) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}

export default app;
