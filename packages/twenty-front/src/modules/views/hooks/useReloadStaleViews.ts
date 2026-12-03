import { useUpdateMetadataStoreDraft } from '@/metadata-store/hooks/useUpdateMetadataStoreDraft';
import { type MetadataEntityKey } from '@/metadata-store/states/metadataStoreState';
import { type FindMinimalMetadataQuery } from '@/metadata-store/types/MinimalMetadata';
import { getDraftOrCurrentMetadataItems } from '@/metadata-store/utils/getDraftOrCurrentMetadataItems';
import { isMetadataEntityStaleWithChildren } from '@/metadata-store/utils/isMetadataEntityStaleWithChildren';
import { useLoadObjectViews } from '@/views/hooks/useLoadObjectViews';
import { mergeMinimalViewsWithStoredViews } from '@/views/utils/mergeMinimalViewsWithStoredViews';
import { useStore } from 'jotai';
import { useCallback } from 'react';

export const useReloadStaleViews = () => {
  const store = useStore();
  const { replaceDraft, removeOrphansFromDraft, applyChanges } =
    useUpdateMetadataStoreDraft();
  const { reloadStaleObjectViews } = useLoadObjectViews();

  const reloadStaleViews = useCallback(
    async ({
      minimalViews,
      staleEntityKeys,
    }: {
      minimalViews: FindMinimalMetadataQuery['minimalMetadata']['views'];
      staleEntityKeys: MetadataEntityKey[];
    }) => {
      // The minimal metadata is the only query listing every view of the workspace
      if (staleEntityKeys.includes('views')) {
        replaceDraft(
          'views',
          mergeMinimalViewsWithStoredViews({
            minimalViews,
            storedViews: getDraftOrCurrentMetadataItems({
              store,
              metadataEntityKey: 'views',
            }),
          }),
        );
        removeOrphansFromDraft({ parentMetadataEntityKey: 'views' });
        applyChanges();
      }

      if (
        isMetadataEntityStaleWithChildren({
          metadataEntityKey: 'views',
          staleEntityKeys,
        })
      ) {
        await reloadStaleObjectViews();
      }
    },
    [
      store,
      replaceDraft,
      removeOrphansFromDraft,
      applyChanges,
      reloadStaleObjectViews,
    ],
  );

  return { reloadStaleViews };
};
