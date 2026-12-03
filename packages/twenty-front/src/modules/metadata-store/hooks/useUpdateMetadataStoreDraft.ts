import { isMinimalMetadataReadyState } from '@/metadata-store/states/isMinimalMetadataReadyState';
import {
  ALL_METADATA_ENTITY_KEYS,
  metadataStoreState,
  type MetadataEntityKey,
  type MetadataStoreItem,
} from '@/metadata-store/states/metadataStoreState';
import { type MetadataEntityTypeMap } from '@/metadata-store/types/MetadataEntityTypeMap';
import { type MetadataOneToManyChildEntityKey } from '@/metadata-store/types/MetadataOneToManyChildEntityKey';
import { type MetadataOneToManyParentEntityKey } from '@/metadata-store/types/MetadataOneToManyParentEntityKey';
import { type MetadataOneToManyRelationName } from '@/metadata-store/types/MetadataOneToManyRelationName';
import { getDraftOrCurrentMetadataItems } from '@/metadata-store/utils/getDraftOrCurrentMetadataItems';
import { getMetadataOneToManyParentRelations } from '@/metadata-store/utils/getMetadataOneToManyParentRelations';
import { getMetadataOneToManyRelations } from '@/metadata-store/utils/getMetadataOneToManyRelations';
import { isMetadataOneToManyParentEntityKey } from '@/metadata-store/utils/isMetadataOneToManyParentEntityKey';
import { isMetadataStoreDraftConsistent } from '@/metadata-store/utils/isMetadataStoreDraftConsistent';
import { omitForeignKeyAggregators } from '@/metadata-store/utils/omitForeignKeyAggregators';
import { pickForeignKeyAggregators } from '@/metadata-store/utils/pickForeignKeyAggregators';
import { replaceOneToManyChildren } from '@/metadata-store/utils/replaceOneToManyChildren';
import { updateParentForeignKeyAggregators } from '@/metadata-store/utils/updateParentForeignKeyAggregators';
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

// A parent new to the store collects the children already there, so the child events may arrive in any order
const withForeignKeyAggregatorsOfNewParent = <TParent extends { id: string }>({
  store,
  parentMetadataEntityKey,
  parent,
}: {
  store: JotaiStore;
  parentMetadataEntityKey: MetadataOneToManyParentEntityKey;
  parent: TParent;
}): TParent => ({
  ...parent,
  ...Object.fromEntries(
    Object.values(getMetadataOneToManyRelations(parentMetadataEntityKey)).map(
      ({ childMetadataEntityKey, foreignKey, foreignKeyAggregator }) => [
        foreignKeyAggregator,
        getDraftOrCurrentMetadataItems({
          store,
          metadataEntityKey: childMetadataEntityKey,
        })
          .filter(
            (child) =>
              (child as Record<string, unknown>)[foreignKey] === parent.id,
          )
          .map((child) => child.id),
      ],
    ),
  ),
});

const updateParentsOfChildrenInDraft = ({
  store,
  childMetadataEntityKey,
  addedChildren,
  removedChildren,
}: {
  store: JotaiStore;
  childMetadataEntityKey: MetadataEntityKey;
  addedChildren?: object[];
  removedChildren?: object[];
}) => {
  for (const relation of getMetadataOneToManyParentRelations(
    childMetadataEntityKey,
  )) {
    const updatedParents = updateParentForeignKeyAggregators({
      parents: getDraftOrCurrentMetadataItems({
        store,
        metadataEntityKey: relation.parentMetadataEntityKey,
      }) as ({ id: string } & Record<string, unknown>)[],
      relation,
      addedChildren,
      removedChildren,
    });

    if (!isDefined(updatedParents)) {
      continue;
    }

    store.set(
      metadataStoreState.atomFamily(relation.parentMetadataEntityKey),
      (previousEntry) => ({
        ...previousEntry,
        draft: updatedParents,
        status: 'draft-pending',
      }),
    );
  }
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

      for (const incomingItem of items) {
        const existingIndex = newItems.findIndex(
          (existing) => existing.id === incomingItem.id,
        );

        if (existingIndex >= 0) {
          const item = isMetadataOneToManyParentEntityKey(key)
            ? {
                ...omitForeignKeyAggregators({
                  parentMetadataEntityKey: key,
                  parent: incomingItem,
                }),
                ...pickForeignKeyAggregators({
                  parentMetadataEntityKey: key,
                  parent: newItems[existingIndex],
                }),
              }
            : incomingItem;

          if (!isDeeplyEqual(newItems[existingIndex], item)) {
            newItems[existingIndex] = item;
          }
        } else {
          newItems = [
            ...newItems,
            isMetadataOneToManyParentEntityKey(key)
              ? withForeignKeyAggregatorsOfNewParent({
                  store,
                  parentMetadataEntityKey: key,
                  parent: incomingItem,
                })
              : incomingItem,
          ];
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

      updateParentsOfChildrenInDraft({
        store,
        childMetadataEntityKey: key,
        addedChildren: items,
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
      const removedItems = baseItems.filter((existing) =>
        idsToDelete.has(existing.id),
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

      updateParentsOfChildrenInDraft({
        store,
        childMetadataEntityKey: key,
        removedChildren: removedItems,
      });
    },
    [store],
  );

  const replaceOneToManyInDraft = useCallback(
    <
      TParentEntityKey extends MetadataOneToManyParentEntityKey,
      TRelationName extends MetadataOneToManyRelationName<TParentEntityKey>,
    >({
      parentMetadataEntityKey,
      relationName,
      parentIds,
      children,
    }: {
      parentMetadataEntityKey: TParentEntityKey;
      relationName: TRelationName;
      parentIds: string[];
      children: MetadataEntityTypeMap[MetadataOneToManyChildEntityKey<
        TParentEntityKey,
        TRelationName
      >][];
    }) => {
      const { childMetadataEntityKey, foreignKey } =
        getMetadataOneToManyRelations(parentMetadataEntityKey)[relationName];

      const childItems = getDraftOrCurrentMetadataItems({
        store,
        metadataEntityKey: childMetadataEntityKey,
      });

      store.set(metadataStoreState.atomFamily(childMetadataEntityKey), {
        ...store.get(metadataStoreState.atomFamily(childMetadataEntityKey)),
        draft: replaceOneToManyChildren<object>({
          children: childItems,
          foreignKey,
          parentIds,
          replacingChildren: children,
        }),
        status: 'draft-pending',
      });
    },
    [store],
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

  // Applies to current and draft at once: unloading a relation never makes the store inconsistent
  const markOneToManyAsNotLoaded = useCallback(
    ({
      parentMetadataEntityKey,
      parentIds,
    }: {
      parentMetadataEntityKey: MetadataOneToManyParentEntityKey;
      parentIds: string[];
    }) => {
      if (parentIds.length === 0) {
        return;
      }

      const unloadedParentIds = new Set(parentIds);
      const unloadParents = (parents: object[]) =>
        parents.map((parent) =>
          unloadedParentIds.has((parent as { id: string }).id)
            ? omitForeignKeyAggregators({ parentMetadataEntityKey, parent })
            : parent,
        );

      store.set(
        metadataStoreState.atomFamily(parentMetadataEntityKey),
        (previousEntry) => ({
          ...previousEntry,
          current: unloadParents(previousEntry.current),
          draft: unloadParents(previousEntry.draft),
        }),
      );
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
    replaceOneToManyInDraft,
    removeOrphansFromDraft,
    markOneToManyAsNotLoaded,
    resetMetadataStore: reset,
  };
};
