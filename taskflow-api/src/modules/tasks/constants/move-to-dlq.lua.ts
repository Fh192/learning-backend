export const moveToDLQScript = `
    local pending = redis.call('XPENDING', KEYS[1], ARGV[1], ARGV[2], ARGV[2], 1)

    if #pending == 0 then
        return 0
    end

    if pending[1][2] ~= ARGV[4] then
        return 0
    end

    redis.call('XADD', KEYS[2], '*', 'data', ARGV[3])
    redis.call('XACK', KEYS[1], ARGV[1], ARGV[2])
`