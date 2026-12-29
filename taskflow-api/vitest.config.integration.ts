import { defineConfig } from 'vitest/config'
import { setupIntegration } from './test/setup-integration.js'

setupIntegration()

export default defineConfig({
    resolve: { tsconfigPaths: true },
    test: {
        globals: true,
        include: ['**/*.integration-spec.ts'],
        fileParallelism: false,
    },
})