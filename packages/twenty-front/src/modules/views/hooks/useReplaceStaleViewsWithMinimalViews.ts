import { useUpdateMetadataStoreDraft } from '@/metadata-store/hooks/useUpdateMetadataStoreDraft';
import { type MetadataEntityKey } from '@/metadata-store/states/metadataStoreState';
import { type FlatView } from '@/metadata-store/types/FlatView';
import { type FindMinimalMetadataQuery } from '@/metadata-store/types/MinimalMetadata';
import { useCallback } from 'react';

export const useReplaceStaleViewsWithMinimalViews = () => {
  const { replaceDraft, removeOrphansFromDraft, applyChanges } =
    useUpdateMetadataStoreDraft();

  const replaceStaleViewsWithMinimalViews = useCallback(
    ({
      minimalViews,
      staleEntityKeys,
    }: {
      minimalViews: FindMinimalMetadataQuery['minimalMetadata']['views'];
      staleEntityKeys: MetadataEntityKey[];
    }) => {
      if (!staleEntityKeys.includes('views')) {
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

  return { replaceStaleViewsWithMinimalViews };
};
