import { useUpdateMetadataStoreDraft } from '@/metadata-store/hooks/useUpdateMetadataStoreDraft';
import { type MetadataEntityKey } from '@/metadata-store/states/metadataStoreState';
import { type FlatView } from '@/metadata-store/types/FlatView';
import { type FindMinimalMetadataQuery } from '@/metadata-store/types/MinimalMetadata';
import { isMetadataEntityStaleWithChildren } from '@/metadata-store/utils/isMetadataEntityStaleWithChildren';
import { useCallback } from 'react';

export const useResetStaleViews = () => {
  const { replaceDraft, removeOrphansFromDraft, applyChanges } =
    useUpdateMetadataStoreDraft();

  const resetStaleViews = useCallback(
    ({
      minimalViews,
      staleEntityKeys,
    }: {
      minimalViews: FindMinimalMetadataQuery['minimalMetadata']['views'];
      staleEntityKeys: MetadataEntityKey[];
    }) => {
      if (
        !isMetadataEntityStaleWithChildren({
          metadataEntityKey: 'views',
          staleEntityKeys,
        })
      ) {
        return;
      }

      replaceDraft(
        'views',
        minimalViews.map(
          ({ __typename: _typename, ...minimalView }) =>
            minimalView as FlatView,
        ),
      );
      removeOrphansFromDraft({ parentMetadataEntityKey: 'views' });
      applyChanges();
    },
    [replaceDraft, removeOrphansFromDraft, applyChanges],
  );

  return { resetStaleViews };
};
