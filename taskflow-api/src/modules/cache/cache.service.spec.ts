import { RedisService } from "../redis/redis.service.js"
import { CacheService } from "./cache.service.js"
import { Test } from "@nestjs/testing"
import { CacheModule } from "./cache.module.js"

describe('CacheService', () => {
    let service: CacheService

    const redis = {
        client: {
            get: vi.fn(),
            set: vi.fn(),
            del: vi.fn()
        }
    }

    beforeEach(async () => {
        vi.clearAllMocks()

        const module = await Test.createTestingModule({
            imports: [CacheModule]
        })
            .overrideProvider(RedisService)
            .useValue(redis)
            .compile()

        service = module.get(CacheService)
    })

    describe('getOrSet', () => {
        const KEY = 'test:1'
        const VALUE = { test: true }
        const TTL = 60

        it('Cache Hit', async () => {
            redis.client.get.mockResolvedValue(JSON.stringify(VALUE))

            const factory = vi.fn().mockResolvedValue(VALUE)
            const value = await service.getOrSet(KEY, factory, TTL)

            expect(value).toEqual(VALUE)
            expect(factory).not.toHaveBeenCalled()
            expect(redis.client.set).not.toHaveBeenCalled()
        })

        it('Cache Miss', async () => {
            redis.client.get.mockResolvedValue(null)

            const factory = vi.fn().mockResolvedValue(VALUE)
            const value = await service.getOrSet(KEY, factory, TTL)

            expect(value).toEqual(VALUE)
            expect(factory).toHaveBeenCalled()
            expect(redis.client.set).toHaveBeenCalledWith(
                KEY,
                JSON.stringify(VALUE),
                {
                    expiration: {
                        type: 'EX',
                        value: TTL,
                    },
                },
            )
        })

        it('factory error', async () => {
            redis.client.get.mockResolvedValue(null)
            const err = new Error('Factory error')
            const factory = vi.fn().mockRejectedValue(err)

            await expect(service.getOrSet(KEY, factory, TTL)).rejects.toThrow(err)
            expect(redis.client.set).not.toHaveBeenCalled()
        })

        it('false value in cache', async () => {
            redis.client.get.mockResolvedValue('false')
            const factory = vi.fn().mockResolvedValue(false)

            const value = await service.getOrSet(KEY, factory, TTL)

            expect(value).toBe(false)
            expect(factory).not.toHaveBeenCalled()
        })

        it('10 parallel requests with the same key calls factory and set once', async () => {
            redis.client.get.mockResolvedValue(null)
            const factory = vi.fn().mockResolvedValue(VALUE)

            await Promise.all(Array.from({ length: 10 }, () => {
                return service.getOrSet(KEY, factory, TTL)
            }))

            expect(redis.client.get).toHaveBeenCalledTimes(1)
            expect(redis.client.set).toHaveBeenCalledTimes(1)
            expect(factory).toHaveBeenCalledTimes(1)
        })

        it('10 parallel requests with different keys calls factory and set 10 times', async () => {
            redis.client.get.mockResolvedValue(null)
            const factory = vi.fn().mockResolvedValue(VALUE)

            await Promise.all(Array.from({ length: 10 }, (_, i) => {
                return service.getOrSet(`${KEY}:${i}`, factory, TTL)
            }))

            expect(redis.client.get).toHaveBeenCalledTimes(10)
            expect(redis.client.set).toHaveBeenCalledTimes(10)
            expect(factory).toHaveBeenCalledTimes(10)
        })

        it('10 parallel requests rejects if factory throws error once', async () => {
            redis.client.get.mockResolvedValue(null)
            const factory = vi.fn().mockRejectedValueOnce(new Error('Failed')).mockResolvedValue(VALUE)

            const result = await Promise.allSettled(Array.from({ length: 10 }, () => {
                return service.getOrSet(KEY, factory, TTL)
            }))

            for (const item of result) {
                expect(item.status).toBe('rejected')
            }
        })

        it('calls factory again after a previous factory error', async () => {
            redis.client.get.mockResolvedValue(null)
            const factory = vi.fn().mockRejectedValueOnce(new Error('Failed')).mockResolvedValueOnce(VALUE)

            await expect(service.getOrSet(KEY, factory, TTL)).rejects.toThrow()

            const value = await service.getOrSet(KEY, factory, TTL)

            expect(value).toEqual(VALUE)
            expect(factory).toHaveBeenCalledTimes(2)
            expect(redis.client.set).toHaveBeenCalledTimes(1)
        })

        it('calls factory again after a successful cache miss', async () => {
            redis.client.get.mockResolvedValue(null)
            const factory = vi.fn().mockResolvedValue(VALUE)

            await expect(service.getOrSet(KEY, factory, TTL)).resolves.toEqual(VALUE)
            await expect(service.getOrSet(KEY, factory, TTL)).resolves.toEqual(VALUE)
            expect(factory).toHaveBeenCalledTimes(2)
            expect(redis.client.set).toHaveBeenCalledTimes(2)
        })
    })
})