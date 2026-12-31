import { type CacheScript } from 'src/engine/core-modules/cache-storage/types/cache-script.type';

export const PRUNE_INBOX_THREAD_WATCHERS_SCRIPT: CacheScript = {
  name: 'prune-inbox-thread-watchers',
  source: `
local liveWatchers = {}
for index = 2, #ARGV do
  local watchedThreads = redis.call('GET', KEYS[index])
  local isWatchingThread = false
  if watchedThreads then
    for _, threadId in ipairs(cjson.decode(watchedThreads).threadIds) do
      if threadId == ARGV[1] then
        isWatchingThread = true
        break
      end
    end
  end
  if isWatchingThread then
    liveWatchers[#liveWatchers + 1] = ARGV[index]
  else
    redis.call('SREM', KEYS[1], ARGV[index])
  end
end
return liveWatchers
`,
};
