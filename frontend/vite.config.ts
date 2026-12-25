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
          tailwindcss(),
          tanstackStart(),
          nitro({
            preset: 'node-server',
            handlers: [{ route: '/api/**', handler: './server/backend.ts' }],
          }),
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
