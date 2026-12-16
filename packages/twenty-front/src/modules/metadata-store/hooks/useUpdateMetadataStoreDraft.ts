import { isMinimalMetadataReadyState } from '@/metadata-store/states/isMinimalMetadataReadyState';
import { metadataStoreOptimisticUpdatesFamilyState } from '@/metadata-store/states/metadataStoreOptimisticUpdatesFamilyState';
import {
  ALL_METADATA_ENTITY_KEYS,
  metadataStoreState,
  type MetadataEntityKey,
  type MetadataStoreItem,
} from '@/metadata-store/states/metadataStoreState';
import { METADATA_ONE_TO_MANY_RELATIONS } from '@/metadata-store/constants/MetadataOneToManyRelations';
import { type MetadataEntityTypeMap } from '@/metadata-store/types/MetadataEntityTypeMap';
import { type MetadataOneToManyRelation } from '@/metadata-store/types/MetadataOneToManyRelation';
import { type MetadataOneToManyParentEntityKey } from '@/metadata-store/types/MetadataOneToManyParentEntityKey';
import { getDraftOrCurrentMetadataItems } from '@/metadata-store/utils/getDraftOrCurrentMetadataItems';
import { getMetadataOneToManyRelations } from '@/metadata-store/utils/getMetadataOneToManyRelations';
import { isMetadataStoreDraftConsistent } from '@/metadata-store/utils/isMetadataStoreDraftConsistent';
import { reconcileIncomingMetadataItem } from '@/metadata-store/utils/reconcileIncomingMetadataItem';
import { useStore, type createStore } from 'jotai';
import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

type JotaiStore = ReturnType<typeof createStore>;

let lastOptimisticUpdateToken = 0;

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

  const reconcileIncomingItems = useCallback(
    <K extends MetadataEntityKey>(
      key: K,
      items: MetadataEntityTypeMap[K][],
    ): MetadataEntityTypeMap[K][] => {
      const baseItems = getDraftOrCurrentMetadataItems({
        store,
        metadataEntityKey: key,
      });
      const optimisticUpdatesAtom =
        metadataStoreOptimisticUpdatesFamilyState.atomFamily(key);
      const optimisticUpdates = { ...store.get(optimisticUpdatesAtom) };

      const reconciledItems = items.map((incomingItem) => {
        const { item, optimisticUpdate } = reconcileIncomingMetadataItem({
          existingItem: baseItems.find(
            (existing) => existing.id === incomingItem.id,
          ),
          incomingItem,
          optimisticUpdate: optimisticUpdates[incomingItem.id],
        });

        if (isDefined(optimisticUpdate)) {
          optimisticUpdates[incomingItem.id] = optimisticUpdate;
        } else {
          delete optimisticUpdates[incomingItem.id];
        }

        return item;
      });

      store.set(optimisticUpdatesAtom, optimisticUpdates);

      return reconciledItems;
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

      for (const item of reconcileIncomingItems(key, items)) {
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
    [store, reconcileIncomingItems],
  );

  const mergeIntoDraft = useCallback(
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

  const updateInDraft = useCallback(
    <K extends MetadataEntityKey>(
      key: K,
      items: MetadataEntityTypeMap[K][],
      collectionHash?: string,
    ) =>
      mergeIntoDraft(key, reconcileIncomingItems(key, items), collectionHash),
    [mergeIntoDraft, reconcileIncomingItems],
  );

  const optimisticUpdateInDraft = useCallback(
    <K extends MetadataEntityKey>(
      key: K,
      items: ({ id: string } & Partial<MetadataEntityTypeMap[K]>)[],
    ): { rollback: () => void } => {
      lastOptimisticUpdateToken += 1;

      const token = lastOptimisticUpdateToken;
      const baseItems = getDraftOrCurrentMetadataItems({
        store,
        metadataEntityKey: key,
      });
      const optimisticUpdatesAtom =
        metadataStoreOptimisticUpdatesFamilyState.atomFamily(key);

      store.set(optimisticUpdatesAtom, (optimisticUpdates) => ({
        ...optimisticUpdates,
        ...Object.fromEntries(
          items.map(({ id, ...values }) => {
            const previousServerValues = optimisticUpdates[id]?.serverValues;
            const existingItem = baseItems.find((item) => item.id === id) as
              | Record<string, unknown>
              | undefined;

            return [
              id,
              {
                token,
                values,
                serverValues: Object.fromEntries(
                  Object.keys(values).map((valueKey) => [
                    valueKey,
                    isDefined(previousServerValues) &&
                    valueKey in previousServerValues
                      ? previousServerValues[valueKey]
                      : existingItem?.[valueKey],
                  ]),
                ),
              },
            ];
          }),
        ),
      }));

      mergeIntoDraft(key, items as MetadataEntityTypeMap[K][]);

      const rollback = () => {
        const optimisticUpdates = store.get(optimisticUpdatesAtom);
        const rolledBackIds = items
          .map(({ id }) => id)
          .filter((id) => optimisticUpdates[id]?.token === token);

        if (rolledBackIds.length === 0) {
          return;
        }

        mergeIntoDraft(
          key,
          rolledBackIds.map(
            (id) =>
              ({
                id,
                ...optimisticUpdates[id].serverValues,
              }) as MetadataEntityTypeMap[K],
          ),
        );
        store.set(
          optimisticUpdatesAtom,
          Object.fromEntries(
            Object.entries(optimisticUpdates).filter(
              ([id]) => !rolledBackIds.includes(id),
            ),
          ),
        );
      };

      return { rollback };
    },
    [store, mergeIntoDraft],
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

  const replaceInDraft = useCallback(
    <TEntityKey extends MetadataEntityKey>({
      key,
      items,
      parentIds,
    }: {
      key: TEntityKey;
      items: MetadataEntityTypeMap[TEntityKey][];
      parentIds: string[];
    }) => {
      const parentRelation = Object.values<
        Record<string, MetadataOneToManyRelation>
      >(METADATA_ONE_TO_MANY_RELATIONS)
        .flatMap((relations) => Object.values(relations))
        .find((relation) => relation.childMetadataEntityKey === key);

      if (!isDefined(parentRelation)) {
        return;
      }

      const replacedParentIds = new Set(parentIds);

      replaceDraft(key, [
        ...getDraftOrCurrentMetadataItems({
          store,
          metadataEntityKey: key,
        }).filter(
          (item) =>
            !replacedParentIds.has(
              (item as Record<string, unknown>)[
                parentRelation.foreignKey
              ] as string,
            ),
        ),
        ...items,
      ]);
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
    optimisticUpdateInDraft,
    removeFromDraft,
    replaceInDraft,
    removeOrphansFromDraft,
    resetMetadataStore: reset,
  };
};
