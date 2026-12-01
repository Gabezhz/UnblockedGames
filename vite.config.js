import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import esbuild from 'esbuild';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function buildInlineAssets() {
  const stylesPath = path.resolve(__dirname, 'src/styles.css');
  const appEntryPath = path.resolve(__dirname, 'src/app.js');

  let inlineCss = '';
  if (fs.existsSync(stylesPath)) {
    inlineCss = fs.readFileSync(stylesPath, 'utf8').replace(/<\/style/gi, '<\\/style');
  }

  const result = esbuild.buildSync({
    entryPoints: [appEntryPath],
    bundle: true,
    format: 'iife',
    globalName: 'PlayDeckBundle',
    platform: 'browser',
    target: ['es2020'],
    minify: true,
    write: false,
  });

  const compiledJs = result.outputFiles?.[0]?.text || '';
  const bootJs = `${compiledJs};if(typeof PlayDeckBundle!=='undefined'&&PlayDeckBundle.initApp){try{PlayDeckBundle.initApp();}catch(e){console.error('PlayDeck inline boot error:',e);}}`
    .replace(/<\/script/gi, '<\\/script');

  return { inlineCss, bootJs };
}

export default defineConfig(() => {
  return {
    base: './',
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'inline-playdeck-boot',
        transformIndexHtml: {
          order: 'post',
          handler(html) {
            const { inlineCss, bootJs } = buildInlineAssets();
            let out = html;

            if (inlineCss && !out.includes('id="playdeck-inline-styles"') && out.includes('</head>')) {
              out = out.replace(
                '</head>',
                () => `<style id="playdeck-inline-styles">${inlineCss}</style>\n  </head>`
              );
            }

            if (bootJs && !out.includes('id="playdeck-inline-boot"') && out.includes('</body>')) {
              out = out.replace(
                '</body>',
                () => `<script id="playdeck-inline-boot">${bootJs}</script>\n  </body>`
              );
            }

            return out;
          },
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error) {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(__dirname, 'dist/src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      allowedHosts: true,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
    preview: {
      allowedHosts: true,
    },
  };
});
