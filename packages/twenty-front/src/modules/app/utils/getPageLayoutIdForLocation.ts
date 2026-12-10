import { type getDefaultStore } from 'jotai';
import { matchPath, type Path } from 'react-router-dom';
import { AppPath, StandardObjectNameSingular } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { objectMetadataItemFamilySelector } from '@/object-metadata/states/objectMetadataItemFamilySelector';
import { recordPageLayoutByObjectMetadataIdFamilySelector } from '@/page-layout/states/selectors/recordPageLayoutByObjectMetadataIdFamilySelector';

const DASHBOARD_NAME_SINGULAR = StandardObjectNameSingular.Dashboard;

export const getPageLayoutIdForLocation = ({
  location,
  store,
}: {
  location: Pick<Path, 'pathname'>;
  store: ReturnType<typeof getDefaultStore>;
}): string | null => {
  const recordShowMatch = matchPath(AppPath.RecordShowPage, location.pathname);

  if (isDefined(recordShowMatch?.params.objectNameSingular)) {
    const objectNameSingular = recordShowMatch.params.objectNameSingular;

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
