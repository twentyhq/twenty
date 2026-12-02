import { type getDefaultStore } from 'jotai';
import { type Location, matchPath } from 'react-router-dom';
import { AppPath, StandardObjectNameSingular } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { objectMetadataItemFamilySelector } from '@/object-metadata/states/objectMetadataItemFamilySelector';
import { getRecordPageForPathname } from '@/app/utils/getRecordPageForPathname';
import { recordPageLayoutByObjectMetadataIdFamilySelector } from '@/page-layout/states/selectors/recordPageLayoutByObjectMetadataIdFamilySelector';

const DASHBOARD_NAME_SINGULAR = StandardObjectNameSingular.Dashboard;

export const getPageLayoutIdForLocation = ({
  location,
  store,
}: {
  location: Location;
  store: ReturnType<typeof getDefaultStore>;
}): string | null => {
  const recordPage = getRecordPageForPathname(location.pathname);
  const objectNameSingular =
    recordPage?.recordShowPages.at(-1)?.objectNameSingular;

  if (isDefined(objectNameSingular)) {
    if (objectNameSingular === DASHBOARD_NAME_SINGULAR) {
      return null;
    }

    const objectMetadataItem = store.get(
      objectMetadataItemFamilySelector.selectorFamily({
        objectName: objectNameSingular,
        objectNameType: 'singular',
      }),
    );

    if (!isDefined(objectMetadataItem)) {
      return null;
    }

    const recordPageLayout = store.get(
      recordPageLayoutByObjectMetadataIdFamilySelector.selectorFamily({
        objectMetadataId: objectMetadataItem.id,
      }),
    );

    return isDefined(recordPageLayout) ? recordPageLayout.id : null;
  }

  const pageLayoutMatch = matchPath(AppPath.PageLayoutPage, location.pathname);

  if (isDefined(pageLayoutMatch?.params.pageLayoutId)) {
    return pageLayoutMatch.params.pageLayoutId;
  }

  return null;
};
