import { isMinimalMetadataReadyState } from '@/metadata-store/states/isMinimalMetadataReadyState';
import {
  ALL_METADATA_ENTITY_KEYS,
  metadataStoreState,
  type MetadataEntityKey,
  type MetadataStoreItem,
} from '@/metadata-store/states/metadataStoreState';
import { type MetadataEntityTypeMap } from '@/metadata-store/types/MetadataEntityTypeMap';
import { type MetadataOneToManyParentEntityKey } from '@/metadata-store/types/MetadataOneToManyParentEntityKey';
import { getDraftOrCurrentMetadataItems } from '@/metadata-store/utils/getDraftOrCurrentMetadataItems';
import { getMetadataOneToManyRelations } from '@/metadata-store/utils/getMetadataOneToManyRelations';
import { isMetadataStoreDraftConsistent } from '@/metadata-store/utils/isMetadataStoreDraftConsistent';
import { useStore, type createStore } from 'jotai';
import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

type JotaiStore = ReturnType<typeof createStore>;

const EMPTY_ENTRY: MetadataStoreItem = {
  current: [],
  draft: [],
  status: 'empty',
};

export const resetMetadataStore = (store: JotaiStore) => {
  for (const key of ALL_METADATA_ENTITY_KEYS) {
    store.set(metadataStoreState.atomFamily(key), EMPTY_ENTRY);
  }

  store.set(isMinimalMetadataReadyState.atom, false);
};

const changeMetadataEntityAsUpToDate = (
  store: JotaiStore,
  metadataEntityKey: MetadataEntityKey,
) => {
  const entry = store.get(metadataStoreState.atomFamily(metadataEntityKey));

  store.set(metadataStoreState.atomFamily(metadataEntityKey), {
    ...entry,
    current: entry.draft,
    draft: [],
    status: 'up-to-date',
    currentCollectionHash:
      entry.draftCollectionHash ?? entry.currentCollectionHash,
    draftCollectionHash: undefined,
  });
};

export const useUpdateMetadataStoreDraft = () => {
  const store = useStore();

  const replaceDraft = useCallback(
    <K extends MetadataEntityKey>(
      key: K,
      data: MetadataEntityTypeMap[K][],
      collectionHash?: string,
    ) => {
      const currentEntry = store.get(metadataStoreState.atomFamily(key));

      if (
        currentEntry.status === 'up-to-date' &&
        isDeeplyEqual(currentEntry.current, data)
      ) {
        if (
          isDefined(currentEntry.draftCollectionHash) &&
          currentEntry.draftCollectionHash !==
            currentEntry.currentCollectionHash
        ) {
          store.set(metadataStoreState.atomFamily(key), {
            ...currentEntry,
            currentCollectionHash: currentEntry.draftCollectionHash,
            draftCollectionHash: undefined,
          });
        }

        return;
      }

      store.set(metadataStoreState.atomFamily(key), (prev) => ({
        ...prev,
        draft: data,
        status: 'draft-pending' as const,
        ...(collectionHash !== undefined
          ? { draftCollectionHash: collectionHash }
          : {}),
      }));
    },
    [store],
  );

  const applyChanges = useCallback((): {
    hasPersistedAnyMetadataEntity: boolean;
  } => {
    if (!isMetadataStoreDraftConsistent(store)) {
      return { hasPersistedAnyMetadataEntity: false };
    }

    let hasPersistedAnyMetadataEntity = false;

    for (const metadataEntityKey of ALL_METADATA_ENTITY_KEYS) {
      const metadataStoreEntityEntry = store.get(
        metadataStoreState.atomFamily(metadataEntityKey),
      );

      if (metadataStoreEntityEntry.status === 'draft-pending') {
        changeMetadataEntityAsUpToDate(store, metadataEntityKey);
        hasPersistedAnyMetadataEntity = true;
      }
    }

    return { hasPersistedAnyMetadataEntity };
  }, [store]);

  const addToDraft = useCallback(
    <K extends MetadataEntityKey>({
      key,
      items,
      collectionHash,
    }: {
      key: K;
      items: MetadataEntityTypeMap[K][];
      collectionHash?: string;
    }) => {
      if (items.length === 0) {
        return;
      }

      const entry = store.get(metadataStoreState.atomFamily(key));
      const baseItems = getDraftOrCurrentMetadataItems({
        store,
        metadataEntityKey: key,
      });

      let newItems = [...baseItems];

      for (const item of items) {
        const existingIndex = newItems.findIndex(
          (existing) => existing.id === item.id,
        );

        if (existingIndex >= 0) {
          const mergedItem = { ...newItems[existingIndex], ...item };

          if (!isDeeplyEqual(newItems[existingIndex], mergedItem)) {
            newItems[existingIndex] = mergedItem;
          }
        } else {
          newItems = [...newItems, item];
        }
      }

      store.set(metadataStoreState.atomFamily(key), {
        ...entry,
        draft: newItems,
        status: 'draft-pending' as const,
        ...(collectionHash !== undefined
          ? { draftCollectionHash: collectionHash }
          : {}),
      });
    },
    [store],
  );

  const updateInDraft = useCallback(
    <K extends MetadataEntityKey>(
      key: K,
      items: MetadataEntityTypeMap[K][],
      collectionHash?: string,
    ) => {
      if (items.length === 0) {
        return;
      }

      const entry = store.get(metadataStoreState.atomFamily(key));
      const baseItems = getDraftOrCurrentMetadataItems({
        store,
        metadataEntityKey: key,
      });

      let hasChanged = false;
      const newItems = baseItems.map((existing) => {
        const updatedItem = items.find((item) => item.id === existing.id);

        if (!isDefined(updatedItem)) {
          return existing;
        }

        const merged = { ...existing, ...updatedItem };

        if (isDeeplyEqual(existing, merged)) {
          return existing;
        }

        hasChanged = true;

        return merged;
      });

      if (!hasChanged && collectionHash === undefined) {
        return;
      }

      store.set(metadataStoreState.atomFamily(key), {
        ...entry,
        draft: hasChanged ? newItems : baseItems,
        status: 'draft-pending' as const,
        ...(collectionHash !== undefined
          ? { draftCollectionHash: collectionHash }
          : {}),
      });
    },
    [store],
  );

  const removeFromDraft = useCallback(
    <K extends MetadataEntityKey>({
      key,
      itemIds,
      collectionHash,
    }: {
      key: K;
      itemIds: string[];
      collectionHash?: string;
    }) => {
      if (itemIds.length === 0) {
        return;
      }

      const entry = store.get(metadataStoreState.atomFamily(key));
      const baseItems = getDraftOrCurrentMetadataItems({
        store,
        metadataEntityKey: key,
      });

      const idsToDelete = new Set(itemIds);
      const newItems = baseItems.filter(
        (existing) => !idsToDelete.has(existing.id),
      );

      if (
        newItems.length === baseItems.length &&
        collectionHash === undefined
      ) {
        return;
      }

      store.set(metadataStoreState.atomFamily(key), {
        ...entry,
        draft: newItems,
        status: 'draft-pending' as const,
        ...(collectionHash !== undefined
          ? { draftCollectionHash: collectionHash }
          : {}),
      });
    },
    [store],
  );

  const replaceWithChildrenInDraft = useCallback(
    <TParentEntityKey extends MetadataOneToManyParentEntityKey>({
      key,
      isReplaced,
      items,
      childItemsByMetadataEntityKey,
    }: {
      key: TParentEntityKey;
      isReplaced: (item: MetadataEntityTypeMap[TParentEntityKey]) => boolean;
      items: MetadataEntityTypeMap[TParentEntityKey][];
      childItemsByMetadataEntityKey: Partial<{
        [
          TChildEntityKey in MetadataEntityKey
        ]: MetadataEntityTypeMap[TChildEntityKey][];
      }>;
    }) => {
      const storedItems = getDraftOrCurrentMetadataItems({
        store,
        metadataEntityKey: key,
      });
      const replacedItemIds = new Set(
        [...storedItems.filter(isReplaced), ...items].map((item) => item.id),
      );

      replaceDraft(key, [
        ...storedItems.filter((item) => !isReplaced(item)),
        ...items,
      ]);

      for (const { childMetadataEntityKey, foreignKey } of Object.values(
        getMetadataOneToManyRelations(key),
      )) {
        replaceDraft(childMetadataEntityKey, [
          ...getDraftOrCurrentMetadataItems({
            store,
            metadataEntityKey: childMetadataEntityKey,
          }).filter(
            (child) =>
              !replacedItemIds.has(
                (child as Record<string, unknown>)[foreignKey] as string,
              ),
          ),
          ...(childItemsByMetadataEntityKey[childMetadataEntityKey] ?? []),
        ]);
      }
    },
    [store, replaceDraft],
  );

  const removeOrphansFromDraft = useCallback(
    ({
      parentMetadataEntityKey,
    }: {
      parentMetadataEntityKey: MetadataOneToManyParentEntityKey;
    }) => {
      const parentIds = new Set(
        getDraftOrCurrentMetadataItems({
          store,
          metadataEntityKey: parentMetadataEntityKey,
        }).map((parent) => parent.id),
      );

      for (const { childMetadataEntityKey, foreignKey } of Object.values(
        getMetadataOneToManyRelations(parentMetadataEntityKey),
      )) {
        const childItems = getDraftOrCurrentMetadataItems({
          store,
          metadataEntityKey: childMetadataEntityKey,
        });
        const attachedChildItems = childItems.filter((child) =>
          parentIds.has(
            (child as Record<string, unknown>)[foreignKey] as string,
          ),
        );

        if (attachedChildItems.length === childItems.length) {
          continue;
        }

        store.set(metadataStoreState.atomFamily(childMetadataEntityKey), {
          ...store.get(metadataStoreState.atomFamily(childMetadataEntityKey)),
          draft: attachedChildItems,
          status: 'draft-pending',
        });
      }
    },
    [store],
  );

  const reset = useCallback(() => {
    resetMetadataStore(store);
  }, [store]);

  return {
    replaceDraft,
    applyChanges,
    addToDraft,
    updateInDraft,
    removeFromDraft,
    replaceWithChildrenInDraft,
    removeOrphansFromDraft,
    resetMetadataStore: reset,
  };
};
