export const setupIntegration = () => {
    const url = new URL(process.env.DATABASE_URL ?? '')

    if (
        process.env.NODE_ENV !== 'test' ||
        url.hostname !== '127.0.0.1' ||
        url.port !== '5433' ||
        url.pathname !== '/taskflow_test'
    ) {
        throw new Error('Invalid test database connection')
    }
}