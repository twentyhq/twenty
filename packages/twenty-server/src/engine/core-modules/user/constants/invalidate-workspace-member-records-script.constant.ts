import { type CacheScript } from 'src/engine/core-modules/cache-storage/types/cache-script.type';

// Exports and older pods watch the whole hash. The identity index only depends on its prefix.
export const INVALIDATE_WORKSPACE_MEMBER_RECORDS_SCRIPT: CacheScript = {
  name: 'workspace-member:invalidate',
  source: `
local hash = redis.call('GET', KEYS[1])
if hash then
  local identity = string.match(cjson.decode(hash), '^[^:]+')
  redis.call('SET', KEYS[1], cjson.encode(identity .. ':' .. ARGV[1]), 'KEEPTTL')
end
for i = 2, #KEYS do
  redis.call('SET', KEYS[i], cjson.encode(ARGV[1]), 'PX', ARGV[2])
end
return 1
`,
};
