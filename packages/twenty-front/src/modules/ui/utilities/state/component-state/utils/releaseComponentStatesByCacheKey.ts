import { globalComponentStateAtomCaches } from '@/ui/utilities/state/component-state/utils/globalComponentStateAtomCaches';

export const releaseComponentStatesByCacheKey = (
  shouldReleaseCacheKey: (cacheKey: string) => boolean,
) => {
  globalComponentStateAtomCaches.forEach((atomCache) => {
    for (const cacheKey of atomCache.keys()) {
      if (shouldReleaseCacheKey(cacheKey)) {
        atomCache.delete(cacheKey);
      }
    }
  });
};
