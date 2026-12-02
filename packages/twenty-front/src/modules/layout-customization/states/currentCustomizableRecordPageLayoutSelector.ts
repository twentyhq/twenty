import { pageLayoutsWithRelationsSelector } from '@/page-layout/states/pageLayoutsWithRelationsSelector';
import { currentPageLayoutIdsSelector } from '@/page-layout/states/selectors/currentPageLayoutIdsSelector';
import { createAtomSelector } from '@/ui/utilities/state/jotai/utils/createAtomSelector';
import { PageLayoutType } from '~/generated-metadata/graphql';

export const currentCustomizableRecordPageLayoutSelector = createAtomSelector({
  key: 'currentCustomizableRecordPageLayoutSelector',
  get: ({ get }) => {
    const { first, second } = get(currentPageLayoutIdsSelector);
    const recordLayouts = get(pageLayoutsWithRelationsSelector).filter(
      (layout) =>
        layout.type === PageLayoutType.RECORD_PAGE &&
        (layout.id === first || layout.id === second),
    );

    return recordLayouts.length === 1 ? recordLayouts[0] : null;
  },
});
