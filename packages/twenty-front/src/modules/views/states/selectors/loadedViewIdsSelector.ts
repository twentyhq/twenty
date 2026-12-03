import { metadataStoreState } from '@/metadata-store/states/metadataStoreState';
import { type FlatView } from '@/metadata-store/types/FlatView';
import { isOneToManyLoaded } from '@/metadata-store/utils/isOneToManyLoaded';
import { createAtomSelector } from '@/ui/utilities/state/jotai/utils/createAtomSelector';

export const loadedViewIdsSelector = createAtomSelector<string[]>({
  key: 'loadedViewIdsSelector',
  get: ({ get }) =>
    (get(metadataStoreState, 'views').current as FlatView[])
      .filter((view) =>
        isOneToManyLoaded({ parentMetadataEntityKey: 'views', parent: view }),
      )
      .map((view) => view.id),
});
