import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import {defineConfig} from 'vite';

const rootDir = path.dirname(fileURLToPath(import.meta.url));
const entriesDir = path.resolve(rootDir, 'src/entries');

export default defineConfig(() => {
  return {
    root: entriesDir,
    publicDir: path.resolve(rootDir, 'public'),
    base: './',
    plugins: [
      react(),
      tailwindcss(),
      // Syncs compiled static pages (including /api/interactions/index.html) and assets
      // to both dist/ and the repository root so GitHub Pages and Vercel serve identically.
      {
        name: 'sync-static-root-output',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(rootDir, 'dist');
          const srcAssets = path.resolve(rootDir, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }

          if (!fs.existsSync(distDir)) {
            return;
          }

          const rootBuiltAssets = path.resolve(rootDir, 'assets');
          if (fs.existsSync(rootBuiltAssets)) {
            fs.rmSync(rootBuiltAssets, {recursive: true, force: true});
          }

          const distBuiltAssets = path.resolve(distDir, 'assets');
          if (fs.existsSync(distBuiltAssets)) {
            fs.cpSync(distBuiltAssets, rootBuiltAssets, {recursive: true, force: true});
          }

          const rootApiDir = path.resolve(rootDir, 'api');
          if (fs.existsSync(rootApiDir)) {
            fs.rmSync(rootApiDir, {recursive: true, force: true});
          }

          const distApiDir = path.resolve(distDir, 'api');
          if (fs.existsSync(distApiDir)) {
            fs.cpSync(distApiDir, rootApiDir, {recursive: true, force: true});
          }

          const staticRootFiles = [
            'index.html',
            'linked-roles.html',
            'terms.html',
            'privacy.html',
            '404.html',
            'favicon.ico',
            '.nojekyll',
          ];

          for (const filename of staticRootFiles) {
            const srcFile = path.resolve(distDir, filename);
            const destFile = path.resolve(rootDir, filename);
            if (fs.existsSync(srcFile)) {
              fs.copyFileSync(srcFile, destFile);
            }
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': rootDir,
      },
    },
    build: {
      outDir: path.resolve(rootDir, 'dist'),
      emptyOutDir: true,
      rollupOptions: {
        input: {
          main: path.resolve(entriesDir, 'index.html'),
          'linked-roles': path.resolve(entriesDir, 'linked-roles.html'),
          interactions: path.resolve(entriesDir, 'api/interactions/index.html'),
          terms: path.resolve(entriesDir, 'terms.html'),
          privacy: path.resolve(entriesDir, 'privacy.html'),
        },
      },
    },
    server: {
      fs: {
        allow: [rootDir],
      },
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
