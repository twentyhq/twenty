import { type CacheScript } from 'src/engine/core-modules/cache-storage/types/cache-script.type';

// A missing bucket is already full, so only an existing one is topped up, never past its burst
export const REFUND_TOKEN_BUCKET_SCRIPT: CacheScript = {
  name: 'throttler:refund-token-bucket',
  source: `
local refund = tonumber(ARGV[1])
local burst = tonumber(ARGV[2])
local tokens = tonumber(redis.call('HGET', KEYS[1], 't'))

if tokens == nil then
  return 0
end

local refilled = tokens + refund
if refilled > burst then refilled = burst end

redis.call('HSET', KEYS[1], 't', tostring(refilled))

return 1
`,
};
