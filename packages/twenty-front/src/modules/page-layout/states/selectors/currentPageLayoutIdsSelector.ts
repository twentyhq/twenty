import { matchPath } from 'react-router-dom';
import { AppPath, StandardObjectNameSingular } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { getRecordPageForPathname } from '@/app/utils/getRecordPageForPathname';
import { objectMetadataItemFamilySelector } from '@/object-metadata/states/objectMetadataItemFamilySelector';
import { dashboardPageLayoutIdFamilySelector } from '@/page-layout/states/selectors/dashboardPageLayoutIdFamilySelector';
import { type SplitViewPane } from '@/object-record/record-split-view/types/SplitViewPane';
import { currentPageLayoutPathnameState } from '@/page-layout/states/currentPageLayoutPathnameState';
import { recordPageLayoutByObjectMetadataIdFamilySelector } from '@/page-layout/states/selectors/recordPageLayoutByObjectMetadataIdFamilySelector';
import { createAtomSelector } from '@/ui/utilities/state/jotai/utils/createAtomSelector';

import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

export const currentPageLayoutIdsSelector = createAtomSelector<
  Record<SplitViewPane, string | null>
>({
  key: 'currentPageLayoutIdsSelector',
  get: ({ get }) => {
    const pathname = get(currentPageLayoutPathnameState);
    const recordPage = getRecordPageForPathname(pathname);

    if (!isDefined(recordPage)) {
      return {
        first:
          matchPath(AppPath.PageLayoutPage, pathname)?.params.pageLayoutId ??
          null,
        second: null,
      };
    }

    const getLayoutId = (page: typeof recordPage.recordShowPages.first) => {
      if (!isDefined(page)) {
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
      first: getLayoutId(recordPage.recordShowPages.first),
      second: getLayoutId(recordPage.recordShowPages.second),
    };
  },
  areEqual: isDeeplyEqual,
});
