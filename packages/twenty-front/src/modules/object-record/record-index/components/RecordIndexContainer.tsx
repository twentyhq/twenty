import { styled } from '@linaria/react';

import { RecordBoardContainer } from '@/object-record/record-board/components/RecordBoardContainer';
import { RecordGroupTabsPortalProvider } from '@/object-record/record-group/components/RecordGroupTabsPortalProvider';
import { RecordIndexTableContainer } from '@/object-record/record-index/components/RecordIndexTableContainer';
import { recordIndexViewTypeState } from '@/object-record/record-index/states/recordIndexViewTypeState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';

import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';

import { RecordIndexCalendarContainer } from '@/object-record/record-index/components/RecordIndexCalendarContainer';
import { RecordIndexEmptyStateNotShared } from '@/object-record/record-index/components/RecordIndexEmptyStateNotShared';
import { RecordIndexFiltersToContextStoreEffect } from '@/object-record/record-index/components/RecordIndexFiltersToContextStoreEffect';
import { RecordIndexFocusRestoreEffect } from '@/object-record/record-index/components/RecordIndexFocusRestoreEffect';
import { RecordIndexLeaveCleanupEffect } from '@/object-record/record-index/components/RecordIndexLeaveCleanupEffect';
import { RecordIndexPaneBlurCleanupEffect } from '@/object-record/record-index/components/RecordIndexPaneBlurCleanupEffect';
import { useHasCurrentViewNonReadableFields } from '@/object-record/record-index/hooks/useHasCurrentViewNonReadableFields';
import { RecordList } from '@/object-record/record-list/components/RecordList';
import { ViewType } from '@/views/types/ViewType';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledContainer = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
  width: 100%;
`;

const StyledContainerWithPadding = styled.div`
  box-sizing: border-box;
  flex: 1;
  margin-left: ${themeCssVariables.spacing[2]};
  min-height: 0;
`;

export const RecordIndexContainer = () => {
  const recordIndexViewType = useAtomComponentStateValue(
    recordIndexViewTypeState,
  );

  const { recordIndexId, objectMetadataItem, objectNameSingular } =
    useRecordIndexContextOrThrow();

  const { hasCurrentViewNonReadableFields, nonReadableViewFieldInfo } =
    useHasCurrentViewNonReadableFields(objectMetadataItem);

  return (
    <StyledContainer>
      {hasCurrentViewNonReadableFields ? (
        <RecordIndexEmptyStateNotShared
          nonReadableViewFieldInfo={nonReadableViewFieldInfo}
        />
      ) : (
        <>
          <RecordIndexFiltersToContextStoreEffect />
          <RecordIndexLeaveCleanupEffect />
          <RecordIndexPaneBlurCleanupEffect />
          <RecordIndexFocusRestoreEffect />
          {recordIndexViewType === ViewType.TABLE && (
            <RecordGroupTabsPortalProvider>
              <RecordIndexTableContainer recordTableId={recordIndexId} />
            </RecordGroupTabsPortalProvider>
          )}
          {recordIndexViewType === ViewType.KANBAN && (
            <StyledContainerWithPadding>
              <RecordBoardContainer
                recordBoardId={recordIndexId}
                viewBarId={recordIndexId}
                objectNameSingular={objectNameSingular}
              />
            </StyledContainerWithPadding>
          )}
          {recordIndexViewType === ViewType.CALENDAR && (
            <StyledContainerWithPadding>
              <RecordIndexCalendarContainer />
            </StyledContainerWithPadding>
          )}
          {recordIndexViewType === ViewType.LIST && (
            <StyledContainerWithPadding>
              <RecordList />
            </StyledContainerWithPadding>
          )}
        </>
      )}
    </StyledContainer>
  );
};
