import { PageLayoutComponentInstanceContext } from '@/page-layout/states/contexts/PageLayoutComponentInstanceContext';
import { pageLayoutDraftComponentState } from '@/page-layout/states/pageLayoutDraftComponentState';
import { createAtomComponentSelector } from '@/ui/utilities/state/jotai/utils/createAtomComponentSelector';
import {
  type PageLayoutFilter,
  PageLayoutFilterType,
} from '~/generated-metadata/graphql';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

export const dashboardDraftDateFiltersComponentSelector =
  createAtomComponentSelector<PageLayoutFilter[]>({
    key: 'dashboardDraftDateFiltersComponentSelector',
    componentInstanceContext: PageLayoutComponentInstanceContext,
    get:
      (componentStateKey) =>
      ({ get }) =>
        (
          get(pageLayoutDraftComponentState, componentStateKey).filters ?? []
        ).filter(({ type }) => type === PageLayoutFilterType.DATE),
    areEqual: isDeeplyEqual,
  });
