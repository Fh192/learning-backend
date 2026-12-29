import { Response } from "supertest";

export const getRefreshCookie = (response: Response) => {
    const cookie = response.get('Set-Cookie')?.find((cookie) => cookie.startsWith('refreshToken='))

    if (!cookie) {
        throw new Error('Refresh cookie not found')
    }

    const [pair, ...attributes] = cookie.split('; ')
    const value = pair.slice('refreshToken='.length)

    return { pair, attributes, value }
}