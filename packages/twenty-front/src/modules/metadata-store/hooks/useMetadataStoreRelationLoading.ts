import { metadataStoreRelationLoadingState } from '@/metadata-store/states/metadataStoreRelationLoadingState';
import { type MetadataEntityKey } from '@/metadata-store/states/metadataStoreState';
import { areMetadataRelationsLoaded } from '@/metadata-store/utils/areMetadataRelationsLoaded';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { useCallback } from 'react';

export const useMetadataStoreRelationLoading = (
  metadataEntityKey: MetadataEntityKey,
) => {
  const metadataStoreRelationLoading = useAtomFamilyStateValue(
    metadataStoreRelationLoadingState,
    metadataEntityKey,
  );

  const areRelationsLoaded = useCallback(
    ({
      id,
      relations,
    }: {
      id: string;
      relations: readonly MetadataEntityKey[];
    }) =>
      areMetadataRelationsLoaded({
        relationLoading: metadataStoreRelationLoading,
        id,
        relations,
      }),
    [metadataStoreRelationLoading],
  );

  return { areRelationsLoaded };
};
