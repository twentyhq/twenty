import { type MetadataStoreOptimisticUpdate } from '@/metadata-store/types/MetadataStoreOptimisticUpdate';
import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

type MetadataItem = { id: string; updatedAt?: unknown };

const isOlderThan = (
  incomingItem: MetadataItem,
  existingItem: MetadataItem,
): boolean =>
  isNonEmptyString(incomingItem.updatedAt) &&
  isNonEmptyString(existingItem.updatedAt) &&
  new Date(incomingItem.updatedAt) < new Date(existingItem.updatedAt);

export const reconcileIncomingMetadataItem = <TItem extends MetadataItem>({
  existingItem,
  incomingItem,
  optimisticUpdate,
}: {
  existingItem: TItem | undefined;
  incomingItem: TItem;
  optimisticUpdate: MetadataStoreOptimisticUpdate | undefined;
}): {
  item: TItem;
  optimisticUpdate: MetadataStoreOptimisticUpdate | undefined;
} => {
  if (isDefined(existingItem) && isOlderThan(incomingItem, existingItem)) {
    return { item: existingItem, optimisticUpdate };
  }

  const serverItem = { ...existingItem, ...incomingItem };

  if (!isDefined(optimisticUpdate)) {
    return { item: serverItem, optimisticUpdate };
  }

  const incomingValues = incomingItem as Record<string, unknown>;
  const isConfirmed = Object.entries(optimisticUpdate.values).every(
    ([key, value]) => isDeeplyEqual(incomingValues[key], value),
  );

  if (isConfirmed) {
    return { item: serverItem, optimisticUpdate: undefined };
  }

  return {
    item: { ...serverItem, ...optimisticUpdate.values },
    optimisticUpdate: {
      ...optimisticUpdate,
      serverValues: Object.fromEntries(
        Object.keys(optimisticUpdate.values).map((key) => [
          key,
          incomingValues[key],
        ]),
      ),
    },
  };
};
