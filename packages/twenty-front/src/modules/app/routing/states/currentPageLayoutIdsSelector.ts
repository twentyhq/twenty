import { matchPath } from 'react-router-dom';
import { AppPath, StandardObjectNameSingular } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type SplitViewPanePage } from '@/app/routing/split-view/types/SplitViewPanePage';
import { parseSplitViewPagesFromWorkspacePathname } from '@/app/routing/split-view/utils/parseSplitViewPagesFromWorkspacePathname';
import { objectMetadataItemFamilySelector } from '@/object-metadata/states/objectMetadataItemFamilySelector';
import { dashboardPageLayoutIdFamilySelector } from '@/page-layout/states/selectors/dashboardPageLayoutIdFamilySelector';
import { type SplitViewPane } from '@/object-record/record-split-view/types/SplitViewPane';
import { currentWorkspacePathnameState } from '@/app/routing/states/currentWorkspacePathnameState';
import { recordPageLayoutByObjectMetadataIdFamilySelector } from '@/page-layout/states/selectors/recordPageLayoutByObjectMetadataIdFamilySelector';
import { createAtomSelector } from '@/ui/utilities/state/jotai/utils/createAtomSelector';

import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

export const currentPageLayoutIdsSelector = createAtomSelector<
  Record<SplitViewPane, string | null>
>({
  key: 'currentPageLayoutIdsSelector',
  get: ({ get }) => {
    const pathname = get(currentWorkspacePathnameState);
    const pages = parseSplitViewPagesFromWorkspacePathname(pathname);

    if (!isDefined(pages)) {
      return {
        first:
          matchPath(AppPath.PageLayoutPage, pathname)?.params.pageLayoutId ??
          null,
        second: null,
      };
    }

    const getLayoutId = (page: SplitViewPanePage | null) => {
      if (page?.type !== 'record') {
        return null;
      }

      if (page.objectNameSingular === StandardObjectNameSingular.Dashboard) {
        return get(dashboardPageLayoutIdFamilySelector, page.objectRecordId);
      }

      const objectMetadataItem = get(objectMetadataItemFamilySelector, {
        objectName: page.objectNameSingular,
        objectNameType: 'singular',
      });

      if (!isDefined(objectMetadataItem)) {
        return null;
      }

      return (
        get(recordPageLayoutByObjectMetadataIdFamilySelector, {
          objectMetadataId: objectMetadataItem.id,
        })?.id ?? null
      );
    };

    return {
      first: getLayoutId(pages.first),
      second: getLayoutId(pages.second),
    };
  },
  areEqual: isDeeplyEqual,
});
