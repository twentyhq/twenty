import { type CacheScript } from 'src/engine/core-modules/cache-storage/types/cache-script.type';

export const PRUNE_INBOX_THREAD_WATCHERS_SCRIPT: CacheScript = {
  name: 'prune-inbox-thread-watchers',
  source: `
local liveWatchers = {}
for index, watcher in ipairs(ARGV) do
  if redis.call('EXISTS', KEYS[index + 1]) == 1 then
    liveWatchers[#liveWatchers + 1] = watcher
  else
    redis.call('SREM', KEYS[1], watcher)
  end
end
return liveWatchers
`,
};
