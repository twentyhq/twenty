import { metadataStoreState } from '@/metadata-store/states/metadataStoreState';
import { type FlatView } from '@/metadata-store/types/FlatView';
import { isOneToManyLoaded } from '@/metadata-store/utils/isOneToManyLoaded';
import { createAtomFamilySelector } from '@/ui/utilities/state/jotai/utils/createAtomFamilySelector';

export const areObjectViewsLoadedFamilySelector = createAtomFamilySelector<
  boolean,
  string
>({
  key: 'areObjectViewsLoadedFamilySelector',
  get:
    (objectMetadataId) =>
    ({ get }) => {
      const viewsEntry = get(metadataStoreState, 'views');

      return (
        viewsEntry.status !== 'empty' &&
        (viewsEntry.current as FlatView[])
          .filter((view) => view.objectMetadataId === objectMetadataId)
          .every((view) =>
            isOneToManyLoaded({
              parentMetadataEntityKey: 'views',
              parent: view,
            }),
          )
      );
    },
});
