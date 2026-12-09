import { globalComponentStateAtomCaches } from '@/ui/utilities/state/component-state/utils/globalComponentStateAtomCaches';

export const releaseComponentStatesByInstanceIdPart = (
  instanceIdPart: string,
) => {
  globalComponentStateAtomCaches.forEach((atomCache) => {
    for (const cacheKey of atomCache.keys()) {
      if (cacheKey.includes(instanceIdPart)) {
        atomCache.delete(cacheKey);
      }
    }
  });
};
