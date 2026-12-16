import { viteStaticCopy } from 'vite-plugin-static-copy'
import { defineConfig } from 'vite'
import { devtools } from '@tanstack/devtools-vite'

import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import { nitro } from 'nitro/vite'

import viteReact from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const config = defineConfig({
  resolve: { tsconfigPaths: true },
  plugins: [
    ...(!process.env.VITEST
      ? [
          devtools(),
          viteStaticCopy({
            targets: ['cmaps', 'standard_fonts', 'wasm', 'iccs'].map((dir) => ({
              src: 'node_modules/pdfjs-dist/' + dir,
              dest: 'pdfjs',
              rename: { stripBase: 2 },
            })),
          }),
          tailwindcss(),
          tanstackStart(),
          nitro({ preset: 'node-server' }),
        ]
      : []),
    viteReact(),
  ],
  server: { port: 3000 },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/__tests__/setup.ts'],
  },
} as unknown as ReturnType<typeof defineConfig>)

export default config
