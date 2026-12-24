import { RecordIndexContextProvider } from '@/object-record/record-index/contexts/RecordIndexContext';

import { getCommandMenuIdFromRecordIndexId } from '@/command-menu-item/utils/getCommandMenuIdFromRecordIndexId';
import { CommandMenuComponentInstanceContext } from '@/command-menu/states/contexts/CommandMenuComponentInstanceContext';
import { getObjectPermissionsForObject } from '@/object-metadata/utils/getObjectPermissionsForObject';
import { RecordIndexViewBar } from '@/object-record/record-index/components/RecordIndexViewBar';
import { RecordComponentInstanceContextsWrapper } from '@/object-record/components/RecordComponentInstanceContextsWrapper';
import { RecordFieldColumnsProvider } from '@/object-record/record-column-scope/components/RecordFieldColumnsProvider';
import { RecordIndexContainer } from '@/object-record/record-index/components/RecordIndexContainer';
import { RecordIndexContainerContextStoreNumberOfSelectedRecordsEffect } from '@/object-record/record-index/components/RecordIndexContainerContextStoreNumberOfSelectedRecordsEffect';
import { RecordIndexEmptyStateNotShared } from '@/object-record/record-index/components/RecordIndexEmptyStateNotShared';
import { RecordIndexLoadBaseOnContextStoreEffect } from '@/object-record/record-index/components/RecordIndexLoadBaseOnContextStoreEffect';
import { RecordIndexPageHeader } from '@/object-record/record-index/components/RecordIndexPageHeader';
import { RecordIndexSavedViewSyncEffect } from '@/object-record/record-index/components/RecordIndexSavedViewSyncEffect';
import { RecordIndexViewDraftSyncEffect } from '@/object-record/record-index/components/RecordIndexViewDraftSyncEffect';
import { RecordIndexViewFieldsSSESyncEffect } from '@/object-record/record-index/components/RecordIndexViewFieldsSSESyncEffect';
import { useRecordIndexContextValue } from '@/object-record/record-index/hooks/useRecordIndexContextValue';
import { useRecordIndexIdFromCurrentContextStore } from '@/object-record/record-index/hooks/useRecordIndexIdFromCurrentContextStore';
import { RECORD_INDEX_DRAG_SELECT_BOUNDARY_CLASS } from '@/ui/utilities/drag-select/constants/RecordIndexDragSelectBoundaryClass';
import { PageCardLayout } from '@/ui/layout/page/components/PageCardLayout';
import { PageTitle } from '@/ui/utilities/page-title/components/PageTitle';
import { useIsAllViewsEnabled } from '@/views/all-views/hooks/useIsAllViewsEnabled';
import { ViewComponentInstanceContext } from '@/views/states/contexts/ViewComponentInstanceContext';
import { RecordIndexViewSettingsEffect } from '@/views/view-settings/components/RecordIndexViewSettingsEffect';
import { styled } from '@linaria/react';
import { memo } from 'react';
import { canAccessThroughAllRecordsOrRlsPermission } from 'twenty-shared/utils';

const StyledIndexContainer = styled.div`
  display: flex;
  flex: 1;
  min-height: 0;
  width: 100%;
`;

export const RecordIndexContainerGater = memo(() => {
  const { recordIndexId, objectMetadataItem } =
    useRecordIndexIdFromCurrentContextStore();

  const recordIndexContextValue = useRecordIndexContextValue({
    recordIndexId,
    objectMetadataItem,
  });

  const isAllViewsEnabled = useIsAllViewsEnabled(
    objectMetadataItem.nameSingular,
  );

  const objectPermissions = getObjectPermissionsForObject(
    recordIndexContextValue.objectPermissionsByObjectMetadataId,
    objectMetadataItem.id,
  );

  const hasObjectReadPermissions = canAccessThroughAllRecordsOrRlsPermission({
    objectRecordsPermissions: objectPermissions,
    operationType: 'read',
  });

  const indexContent = (
    <StyledIndexContainer className={RECORD_INDEX_DRAG_SELECT_BOUNDARY_CLASS}>
      {hasObjectReadPermissions ? (
        <>
          <RecordIndexContainerContextStoreNumberOfSelectedRecordsEffect />
          <RecordIndexContainer />
        </>
      ) : (
        <RecordIndexEmptyStateNotShared />
      )}
    </StyledIndexContainer>
  );

  return (
    <RecordIndexContextProvider value={recordIndexContextValue}>
      <ViewComponentInstanceContext.Provider
        value={{ instanceId: recordIndexId }}
      >
        <RecordComponentInstanceContextsWrapper
          componentInstanceId={recordIndexId}
        >
          <RecordFieldColumnsProvider>
            <CommandMenuComponentInstanceContext.Provider
              value={{
                instanceId: getCommandMenuIdFromRecordIndexId(recordIndexId),
              }}
            >
              <PageTitle title={objectMetadataItem.labelPlural} />
              <PageCardLayout
                header={<RecordIndexPageHeader />}
                secondaryBar={
                  hasObjectReadPermissions && <RecordIndexViewBar />
                }
              >
                {indexContent}
              </PageCardLayout>
            </CommandMenuComponentInstanceContext.Provider>
          </RecordFieldColumnsProvider>
        </RecordComponentInstanceContextsWrapper>
        <RecordIndexLoadBaseOnContextStoreEffect />
        <RecordIndexViewFieldsSSESyncEffect />
        <RecordIndexSavedViewSyncEffect />
        {isAllViewsEnabled && <RecordIndexViewDraftSyncEffect />}
        {isAllViewsEnabled && <RecordIndexViewSettingsEffect />}
      </ViewComponentInstanceContext.Provider>
    </RecordIndexContextProvider>
  );
});
