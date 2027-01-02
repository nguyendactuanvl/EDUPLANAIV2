import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

import fs from 'fs';

const collectUsedLucideIcons = (rootDir: string): Set<string> => {
  const used = new Set<string>(['createLucideIcon', 'Icon']);
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name !== 'node_modules' && entry.name !== 'dist') walk(full);
      } else if (/\.(tsx?|jsx?)$/.test(entry.name)) {
        const text = fs.readFileSync(full, 'utf8');
        if (!text.includes('lucide-react')) continue;
        const re = /import\s*\{([\s\S]*?)\}\s*from\s*['"]lucide-react['"]/g;
        let m: RegExpExecArray | null;
        while ((m = re.exec(text)) !== null) {
          for (const part of m[1].split(',')) {
            const clean = part.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*/g, '').trim();
            if (!clean) continue;
            const orig = clean.replace(/^type\s+/, '').split(/\s+as\s+/)[0]?.trim();
            if (orig) used.add(orig);
          }
        }
      }
    }
  };
  walk(rootDir);
  return used;
};

const stripLucideIconsBarrel = () => {
  let usedIcons: Set<string> | null = null;
  return {
    name: 'strip-lucide-icons-barrel',
    enforce: 'pre' as const,
    buildStart() {
      usedIcons = collectUsedLucideIcons(path.resolve(__dirname, 'src'));
    },
    transform(code: string, id: string) {
      if (id.includes('lucide-react') && id.endsWith('lucide-react.js')) {
        const used = usedIcons || collectUsedLucideIcons(path.resolve(__dirname, 'src'));
        const keptLines = code.split(/\r?\n/).filter((line) => {
          if (line.includes('./icons/index.js') || line.includes('index as icons')) return false;
          if (!line.startsWith('export {')) return true;
          if (!line.includes('./icons/')) return true;
          const names = [...line.matchAll(/\bas\s+([A-Za-z0-9_]+)/g)].map((m) => m[1]);
          return names.some((n) => used.has(n));
        });
        return { code: keptLines.join('\n'), map: null };
      }
      return null;
    },
  };
};

export default defineConfig(({ command }) => {
  return {
    plugins: command === 'build' ? [stripLucideIconsBarrel(), tailwindcss()] : [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
        'react': path.resolve(__dirname, 'node_modules/react'),
        'react-dom': path.resolve(__dirname, 'node_modules/react-dom'),
        'jsxgraph': path.resolve(__dirname, 'node_modules/jsxgraph/distrib/jsxgraphcore.mjs'),
        'mathjs': path.resolve(__dirname, 'node_modules/mathjs/lib/browser/math.js'),
      },
      dedupe: ['react', 'react-dom'],
    },
    css: {
      devSourcemap: false,
    },
    optimizeDeps: {
      holdUntilCrawlEnd: false,
      esbuildOptions: {
        sourcemap: false,
        target: 'esnext',
      },
      include: [
        'react',
        'react-dom',
        'react/jsx-runtime',
        'react/jsx-dev-runtime',
        'react-dom/client',
        'lucide-react',
        'mathjs',
        'clsx',
        'tailwind-merge',
        'lz-string',
        'localforage',
        'react-markdown',
        'remark-gfm',
        'remark-math',
        'rehype-raw',
        'recharts',
        'xlsx',
        'docx',
        'jszip',
        'file-saver',
        'canvas-confetti',
        '@google/genai',
        'firebase/app',
        'firebase/auth',
        'firebase/firestore',
      ],
      exclude: [
        'express',
        'dotenv',
        'jsdom',
        'pdf-parse',
        'word-extractor',
        'html-to-docx',
      ],
    },
    esbuild: {
      jsx: 'automatic',
      legalComments: 'none',
    },
    build: {
      target: 'esnext',
      chunkSizeWarningLimit: 3000,
      assetsInlineLimit: 8192,
      minify: false,
      cssMinify: 'esbuild',
      sourcemap: false,
      reportCompressedSize: false,
      rollupOptions: {
        cache: false,
        maxParallelFileOps: 1,
        treeshake: false,
        output: {
          manualChunks(id) {
            if (id.includes('provincialExamTemplates2026')) {
              return /_batch(?:1[6-9]|2\d|3\d)/.test(id)
                ? 'data-provincial-2026-b'
                : 'data-provincial-2026-a';
            }
            if (!id.includes('node_modules')) return undefined;
            if (id.includes('/react-dom/') || id.includes('/react/') || id.includes('/scheduler/')) return 'vendor-react';
            if (id.includes('three')) return 'vendor-three';
            if (id.includes('pdfjs-dist')) return 'vendor-pdfjs';
            if (id.includes('xlsx')) return 'vendor-xlsx';
            if (id.includes('mammoth')) return 'vendor-mammoth';
            if (id.includes('docx') || id.includes('html-to-docx')) return 'vendor-docx';
            if (id.includes('jspdf') || id.includes('html2canvas') || id.includes('html2pdf')) return 'vendor-pdfout';
            if (id.includes('jsxgraph')) return 'vendor-jsxgraph';
            if (id.includes('mathjs')) return 'vendor-mathjs';
            if (id.includes('recharts') || id.includes('d3-')) return 'vendor-recharts';
            if (id.includes('firestore')) return 'vendor-firestore';
            if (id.includes('firebase')) return 'vendor-firebase';
            if (id.includes('react-markdown') || id.includes('remark-') || id.includes('rehype-') || id.includes('micromark') || id.includes('mdast') || id.includes('hast') || id.includes('unified')) return 'vendor-markdown';
            if (id.includes('lucide-react') || id.includes('motion') || id.includes('clsx') || id.includes('tailwind-merge')) return 'vendor-ui';
            if (id.includes('jszip') || id.includes('file-saver') || id.includes('lz-string') || id.includes('localforage') || id.includes('qrcode') || id.includes('canvas-confetti')) return 'vendor-utils';
            return undefined;
          },
        },
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify file watching is disabled to prevent flickering during agent edits.
      hmr: false,
      ws: false,
      watch: null,
    },
  };
});
