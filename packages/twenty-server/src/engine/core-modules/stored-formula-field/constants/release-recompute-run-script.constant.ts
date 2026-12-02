import { type CacheScript } from 'src/engine/core-modules/cache-storage/types/cache-script.type';

// A run that outlived its lock must not free the lock a later run now holds
export const RELEASE_RECOMPUTE_RUN_SCRIPT: CacheScript = {
  name: 'release-recompute-run',
  source: `
if redis.call('GET', KEYS[1]) == ARGV[1] then
  return redis.call('DEL', KEYS[1])
end
return 0
`,
};
