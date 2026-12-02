import { matchPath } from 'react-router-dom';
import { AppPath, StandardObjectNameSingular } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type RecordPage } from '@/object-record/types/RecordPage';
import { matchRecordPages } from '@/object-record/utils/matchRecordPages';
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
    const pages = matchRecordPages(pathname);

    if (!isDefined(pages)) {
      return {
        first:
          matchPath(AppPath.PageLayoutPage, pathname)?.params.pageLayoutId ??
          null,
        second: null,
      };
    }

    const getLayoutId = (page: RecordPage | null) => {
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
