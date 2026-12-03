import { FIND_MINIMAL_METADATA } from '@/metadata-store/graphql/queries/findMinimalMetadata';
import { useUpdateMetadataStoreDraft } from '@/metadata-store/hooks/useUpdateMetadataStoreDraft';
import {
  ALL_METADATA_ENTITY_KEYS,
  metadataStoreState,
  type MetadataEntityKey,
} from '@/metadata-store/states/metadataStoreState';
import { type FlatObjectMetadataItem } from '@/metadata-store/types/FlatObjectMetadataItem';
import { type FindMinimalMetadataQuery } from '@/metadata-store/types/MinimalMetadata';
import { getDraftOrCurrentMetadataItems } from '@/metadata-store/utils/getDraftOrCurrentMetadataItems';
import { mergeMinimalViewsWithStoredViews } from '@/metadata-store/utils/mergeMinimalViewsWithStoredViews';
import { invalidateMetadataEntitiesWithOutdatedCacheShape } from '@/metadata-store/utils/invalidateMetadataEntitiesWithOutdatedCacheShape';
import { isMetadataEntityStaleWithChildren } from '@/metadata-store/utils/isMetadataEntityStaleWithChildren';
import { mapAllMetadataNameToEntityKey } from '@/metadata-store/utils/mapAllMetadataNameToEntityKey';
import { useApolloClient } from '@apollo/client/react';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';

export const useLoadMinimalMetadata = () => {
  const client = useApolloClient();
  const store = useStore();
  const { replaceDraft, removeOrphansFromDraft, applyChanges } =
    useUpdateMetadataStoreDraft();

  const loadMinimalMetadata = useCallback(async () => {
    const result = await client.query<FindMinimalMetadataQuery>({
      query: FIND_MINIMAL_METADATA,
      fetchPolicy: 'network-only',
    });

    if (!isDefined(result.data?.minimalMetadata)) {
      return null;
    }

    const { objectMetadataItems, views, collectionHashes } =
      result.data.minimalMetadata;

    invalidateMetadataEntitiesWithOutdatedCacheShape(store);

    const staleEntityKeys: MetadataEntityKey[] = [];

    const entityKeysWithServerHash = new Set<MetadataEntityKey>();

    if (isDefined(collectionHashes)) {
      for (const { collectionName, hash } of collectionHashes) {
        const entityKey = mapAllMetadataNameToEntityKey(collectionName);

        if (!isDefined(entityKey)) {
          continue;
        }

        entityKeysWithServerHash.add(entityKey);

        const entry = store.get(metadataStoreState.atomFamily(entityKey));

        if (entry.currentCollectionHash !== hash) {
          staleEntityKeys.push(entityKey);
        }

        store.set(metadataStoreState.atomFamily(entityKey), (prev) => ({
          ...prev,
          draftCollectionHash: hash,
        }));
      }
    }

    for (const entityKey of ALL_METADATA_ENTITY_KEYS) {
      if (
        !entityKeysWithServerHash.has(entityKey) &&
        !staleEntityKeys.includes(entityKey)
      ) {
        staleEntityKeys.push(entityKey);
      }
    }

    const objectsEntry = store.get(
      metadataStoreState.atomFamily('objectMetadataItems'),
    );

    if (objectsEntry.status === 'empty') {
      store.set(
        metadataStoreState.atomFamily('objectMetadataItems'),
        (prev) => ({
          ...prev,
          current: objectMetadataItems as unknown as FlatObjectMetadataItem[],
          status: 'up-to-date',
          currentCollectionHash: prev.draftCollectionHash,
          draftCollectionHash: undefined,
        }),
      );
    }

    if (
      isMetadataEntityStaleWithChildren({
        metadataEntityKey: 'views',
        staleEntityKeys,
      })
    ) {
      replaceDraft(
        'views',
        mergeMinimalViewsWithStoredViews({
          minimalViews: views,
          storedViews: getDraftOrCurrentMetadataItems({
            store,
            metadataEntityKey: 'views',
          }),
        }),
      );
      removeOrphansFromDraft({ parentMetadataEntityKey: 'views' });
      applyChanges();
    }

    return { staleEntityKeys };
  }, [client, store, replaceDraft, removeOrphansFromDraft, applyChanges]);

  return { loadMinimalMetadata };
};
