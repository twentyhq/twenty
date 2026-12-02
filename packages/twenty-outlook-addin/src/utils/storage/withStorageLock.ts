import { isDefined } from 'twenty-shared/utils';

// Panes share local storage, so an update holds a lock from its read to its write.
// Hosts without Web Locks run it directly, as one pane at a time is the common case.
export const withStorageLock = async ({
  storageKey,
  update,
}: {
  storageKey: string;
  update: () => Promise<void>;
}): Promise<void> => {
  if (!isDefined(navigator.locks)) {
    await update();

    return;
  }

  await navigator.locks.request(storageKey, update);
};
