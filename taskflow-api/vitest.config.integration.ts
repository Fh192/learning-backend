import { defineConfig } from 'vitest/config'

export default defineConfig({
    resolve: { tsconfigPaths: true },
    test: {
        globals: true,
        include: ['**/*.integration-spec.ts'],
        fileParallelism: false,
        setupFiles: ['./test/setup-integration.ts'],
    },
})