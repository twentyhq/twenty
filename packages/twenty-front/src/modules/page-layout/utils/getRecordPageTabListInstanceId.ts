import { type getDefaultStore } from 'jotai';
import { StandardObjectNameSingular } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { objectMetadataItemFamilySelector } from '@/object-metadata/states/objectMetadataItemFamilySelector';
import { recordPageLayoutByObjectMetadataIdFamilySelector } from '@/page-layout/states/selectors/recordPageLayoutByObjectMetadataIdFamilySelector';
import { getTabListInstanceIdFromPageLayoutAndRecord } from '@/page-layout/utils/getTabListInstanceIdFromPageLayoutAndRecord';
import { getWorkspaceSurfaceScopedComponentInstanceId } from '@/ui/layout/hooks/useWorkspaceSurfaceScopedComponentInstanceId';
import { PageLayoutType } from '~/generated-metadata/graphql';

export const getRecordPageTabListInstanceId = ({
  recordId,
  objectNameSingular,
  sidePanelPageInstanceId,
  store,
}: {
  recordId: string;
  objectNameSingular: string;
  sidePanelPageInstanceId?: string;
  store: ReturnType<typeof getDefaultStore>;
}) => {
  // Dashboards resolve their page layout from record data, not object metadata
  if (objectNameSingular === StandardObjectNameSingular.Dashboard) {
    return undefined;
  }

  const objectMetadataItem = store.get(
    objectMetadataItemFamilySelector.selectorFamily({
      objectName: objectNameSingular,
      objectNameType: 'singular',
    }),
  );

  if (!isDefined(objectMetadataItem)) {
    return undefined;
  }

  const recordPageLayout = store.get(
    recordPageLayoutByObjectMetadataIdFamilySelector.selectorFamily({
      objectMetadataId: objectMetadataItem.id,
    }),
  );

  if (!isDefined(recordPageLayout)) {
    return undefined;
  }

  const tabListInstanceId = getTabListInstanceIdFromPageLayoutAndRecord({
    pageLayoutId: recordPageLayout.id,
    layoutType: PageLayoutType.RECORD_PAGE,
    targetRecordIdentifier: {
      id: recordId,
      targetObjectNameSingular: objectNameSingular,
    },
  });

  return isDefined(sidePanelPageInstanceId)
    ? getWorkspaceSurfaceScopedComponentInstanceId({
        componentInstanceId: tabListInstanceId,
        surfaceType: 'side-panel',
        surfaceInstanceId: sidePanelPageInstanceId,
      })
    : tabListInstanceId;
};
