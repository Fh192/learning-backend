export const rotateSessionScript = `
    local exists = redis.call('EXISTS', KEYS[1])
    
    if exists == 0 then 
        return 0
    end

    return redis.call('RENAMENX', KEYS[1], KEYS[2])
`