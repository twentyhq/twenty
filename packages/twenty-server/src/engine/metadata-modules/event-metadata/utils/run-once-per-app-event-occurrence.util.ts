import { type CacheStorageService } from 'src/engine/core-modules/cache-storage/services/cache-storage.service';
import { APP_EVENT_RUN_CLAIM_TTL_MS } from 'src/engine/metadata-modules/event-metadata/constants/app-event-run-claim-ttl-ms.constant';

// Queue job ids carry a random suffix, so a retried emission is only deduplicated by this claim
export const runOncePerAppEventOccurrence = async ({
  cacheStorage,
  claimKey,
  enqueueRun,
}: {
  cacheStorage: Pick<CacheStorageService, 'setIfAbsent' | 'del'>;
  claimKey: string;
  enqueueRun: () => Promise<boolean>;
}): Promise<void> => {
  const hasClaimedOccurrence = await cacheStorage.setIfAbsent(
    claimKey,
    true,
    APP_EVENT_RUN_CLAIM_TTL_MS,
  );

  if (!hasClaimedOccurrence) {
    return;
  }

  let isEnqueued = false;

  try {
    isEnqueued = await enqueueRun();
  } finally {
    if (!isEnqueued) {
      await cacheStorage.del(claimKey);
    }
  }
};
