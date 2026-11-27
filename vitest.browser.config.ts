import { defineConfig } from 'vitest/config'
export default defineConfig({
  test: {
    include: ['tests/*.browser.ts'],
    globalSetup: ['tests/server.ts'],
    testTimeout: 150000,
  },
})
