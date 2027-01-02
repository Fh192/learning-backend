export const slidingWindowScript = `
    local ttl = tonumber(ARGV[1])
    local limit = tonumber(ARGV[2])
    local time = redis.call('TIME')
    local now = tonumber(time[1]) * 1000 + math.floor(tonumber(time[2]) / 1000) 

    redis.call('ZREMRANGEBYSCORE', KEYS[1], '-inf', now - ttl)

    local count = redis.call('ZCARD', KEYS[1])
    local blocked = 0

    if count >= limit then
        blocked = 1
    else 
        redis.call('ZADD', KEYS[1], now, ARGV[3])
        redis.call('PEXPIRE', KEYS[1], ttl)
        count = count + 1
    end

    local oldest = redis.call('ZRANGE', KEYS[1], 0, 0, 'WITHSCORES')
    local timestamp = tonumber(oldest[2])
    local timeToExpire = timestamp + ttl - now

    return { count, timeToExpire, blocked }
`