import { type getDefaultStore } from 'jotai';
import { type Location, matchPath } from 'react-router-dom';
import { AppPath, StandardObjectNameSingular } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { objectMetadataItemFamilySelector } from '@/object-metadata/states/objectMetadataItemFamilySelector';
import { recordPageLayoutByObjectMetadataIdFamilySelector } from '@/page-layout/states/selectors/recordPageLayoutByObjectMetadataIdFamilySelector';

const DASHBOARD_NAME_SINGULAR = StandardObjectNameSingular.Dashboard;

const getRecordPageObjectName = (pathname: string) => {
  const objectNameSingular = matchPath(AppPath.RecordShowPage, pathname)?.params
    .objectNameSingular;

  if (isDefined(objectNameSingular)) {
    return {
      objectName: objectNameSingular,
      objectNameType: 'singular' as const,
    };
  }

  const objectNamePlural = matchPath(AppPath.RecordSplitViewPage, pathname)
    ?.params.objectNamePlural;

  if (isDefined(objectNamePlural)) {
    return { objectName: objectNamePlural, objectNameType: 'plural' as const };
  }

  return null;
};

export const getPageLayoutIdForLocation = ({
  location,
  store,
}: {
  location: Location;
  store: ReturnType<typeof getDefaultStore>;
}): string | null => {
  const recordPageObjectName = getRecordPageObjectName(location.pathname);

  if (isDefined(recordPageObjectName)) {
    const objectMetadataItem = store.get(
      objectMetadataItemFamilySelector.selectorFamily(recordPageObjectName),
    );

    if (
      !isDefined(objectMetadataItem) ||
      objectMetadataItem.nameSingular === DASHBOARD_NAME_SINGULAR
    ) {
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
