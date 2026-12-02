import { RecordIndexContextProvider } from '@/object-record/record-index/contexts/RecordIndexContext';

import { getCommandMenuIdFromRecordIndexId } from '@/command-menu-item/utils/getCommandMenuIdFromRecordIndexId';
import { CommandMenuComponentInstanceContext } from '@/command-menu/states/contexts/CommandMenuComponentInstanceContext';
import { getObjectPermissionsForObject } from '@/object-metadata/utils/getObjectPermissionsForObject';
import { RecordIndexViewBar } from '@/object-record/record-index/components/RecordIndexViewBar';
import { RecordComponentInstanceContextsWrapper } from '@/object-record/components/RecordComponentInstanceContextsWrapper';
import { RecordFieldColumnsProvider } from '@/object-record/record-column-scope/components/RecordFieldColumnsProvider';
import { useObjectPermissions } from '@/object-record/hooks/useObjectPermissions';
import { lastShowPageRecordIdState } from '@/object-record/record-field/ui/states/lastShowPageRecordId';
import { RecordIndexContainer } from '@/object-record/record-index/components/RecordIndexContainer';
import { RecordIndexContainerContextStoreNumberOfSelectedRecordsEffect } from '@/object-record/record-index/components/RecordIndexContainerContextStoreNumberOfSelectedRecordsEffect';
import { RecordIndexEmptyStateNotShared } from '@/object-record/record-index/components/RecordIndexEmptyStateNotShared';
import { RecordIndexLoadBaseOnContextStoreEffect } from '@/object-record/record-index/components/RecordIndexLoadBaseOnContextStoreEffect';
import { RecordIndexPageHeader } from '@/object-record/record-index/components/RecordIndexPageHeader';
import { RecordIndexViewFieldsSSESyncEffect } from '@/object-record/record-index/components/RecordIndexViewFieldsSSESyncEffect';
import { useHandleIndexIdentifierClick } from '@/object-record/record-index/hooks/useHandleIndexIdentifierClick';
import { useRecordIndexFieldMetadataDerivedStates } from '@/object-record/record-index/hooks/useRecordIndexFieldMetadataDerivedStates';
import { useContextStoreObjectMetadataItemOrThrow } from '@/context-store/hooks/useContextStoreObjectMetadataItemOrThrow';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { getRecordIndexIdForWorkspaceSurface } from '@/object-record/record-index/utils/getRecordIndexIdForWorkspaceSurface';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { RECORD_INDEX_DRAG_SELECT_BOUNDARY_CLASS } from '@/ui/utilities/drag-select/constants/RecordIndexDragSelectBoundaryClass';
import { PageCardLayout } from '@/ui/layout/page/components/PageCardLayout';
import { PageTitle } from '@/ui/utilities/page-title/components/PageTitle';
import { ViewComponentInstanceContext } from '@/views/states/contexts/ViewComponentInstanceContext';
import { styled } from '@linaria/react';
import { memo, useCallback } from 'react';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { canAccessThroughAllRecordsOrRlsPermission } from 'twenty-shared/utils';

const StyledIndexContainer = styled.div`
  display: flex;
  flex: 1;
  min-height: 0;
  width: 100%;
`;

export const RecordIndexContainerGater = memo(() => {
  const setLastShowPageRecordId = useSetAtomComponentState(
    lastShowPageRecordIdState,
  );

  const { objectMetadataItem } = useContextStoreObjectMetadataItemOrThrow();
  const contextStoreCurrentViewId = useAtomComponentStateValue(
    contextStoreCurrentViewIdComponentState,
  );
  const workspaceSurface = useWorkspaceSurface();
  const recordIndexId = getRecordIndexIdForWorkspaceSurface({
    objectNamePlural: objectMetadataItem.namePlural,
    viewId: contextStoreCurrentViewId ?? '',
    workspaceSurface,
  });

  const handleIndexRecordsLoaded = useCallback(() => {
    // TODO: find a better way to reset this state ?
    setLastShowPageRecordId(null);
  }, [setLastShowPageRecordId]);

  const { indexIdentifierUrl } = useHandleIndexIdentifierClick({
    objectMetadataItem,
  });

  const { objectPermissionsByObjectMetadataId } = useObjectPermissions();
  const objectPermissions = getObjectPermissionsForObject(
    objectPermissionsByObjectMetadataId,
    objectMetadataItem.id,
  );

  const hasObjectReadPermissions = canAccessThroughAllRecordsOrRlsPermission({
    objectRecordsPermissions: objectPermissions,
    operationType: 'read',
  });

  const {
    fieldDefinitionByFieldMetadataItemId,
    fieldMetadataItemByFieldMetadataItemId,
    labelIdentifierFieldMetadataItem,
    recordFieldByFieldMetadataItemId,
  } = useRecordIndexFieldMetadataDerivedStates(
    objectMetadataItem,
    recordIndexId,
  );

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
    <RecordIndexContextProvider
      value={{
        objectPermissionsByObjectMetadataId,
        recordIndexId,
        viewBarInstanceId: recordIndexId,
        objectNamePlural: objectMetadataItem.namePlural,
        objectNameSingular: objectMetadataItem.nameSingular,
        objectMetadataItem,
        onIndexRecordsLoaded: handleIndexRecordsLoaded,
        indexIdentifierUrl,
        recordFieldByFieldMetadataItemId,
        labelIdentifierFieldMetadataItem,
        fieldMetadataItemByFieldMetadataItemId,
        fieldDefinitionByFieldMetadataItemId,
      }}
    >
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
      </ViewComponentInstanceContext.Provider>
    </RecordIndexContextProvider>
  );
});
