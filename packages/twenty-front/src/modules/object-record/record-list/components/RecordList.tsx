import { RecordGroupTabs } from '@/object-record/record-group/components/RecordGroupTabs';
import { RecordGroupTabsPortalProvider } from '@/object-record/record-group/components/RecordGroupTabsPortalProvider';
import { RecordIndexScrollRestoration } from '@/object-record/record-index/components/RecordIndexScrollRestoration';
import { RecordIndexRemoveSortingModal } from '@/object-record/record-index/components/RecordIndexRemoveSortingModal';
import { recordIndexIsCompactComponentState } from '@/object-record/record-index/states/recordIndexIsCompactComponentState';
import { hasRecordGroupsComponentSelector } from '@/object-record/record-group/states/selectors/hasRecordGroupsComponentSelector';
import { RecordListBody } from '@/object-record/record-list/components/RecordListBody';
import { RecordListDragDropProvider } from '@/object-record/record-list/components/RecordListDragDropProvider';
import { RecordListFieldTooltip } from '@/object-record/record-list/components/RecordListFieldTooltip';
import { RecordListHotkeyEffect } from '@/object-record/record-list/components/RecordListHotkeyEffect';
import { RecordListRecordGroupsBody } from '@/object-record/record-list/components/RecordListRecordGroupsBody';
import { RecordListResponsiveFieldsEffect } from '@/object-record/record-list/components/RecordListResponsiveFieldsEffect';
import { RecordListRowFocusClickOutsideEffect } from '@/object-record/record-list/components/RecordListRowFocusClickOutsideEffect';
import { RecordListRowFocusUnmountCleanupEffect } from '@/object-record/record-list/components/RecordListRowFocusUnmountCleanupEffect';
import { RecordListScrollToFocusedRowEffect } from '@/object-record/record-list/components/RecordListScrollToFocusedRowEffect';
import { RecordListSSESubscribeEffect } from '@/object-record/record-list/components/RecordListSSESubscribeEffect';
import { RECORD_LIST_ROW_DND_TYPE } from '@/object-record/record-list/constants/RecordListRowDndType';
import { RecordListComponentInstanceContext } from '@/object-record/record-list/states/contexts/RecordListComponentInstanceContext';
import { getRecordListClickOutsideId } from '@/object-record/record-list/utils/getRecordListClickOutsideId';
import { RecordSelectionEscapeHotkeyEffect } from '@/object-record/record-selection/components/RecordSelectionEscapeHotkeyEffect';
import { ScrollWrapper } from '@/ui/utilities/scroll/components/ScrollWrapper';
import { useAvailableComponentInstanceIdOrThrow } from '@/ui/utilities/state/component-state/hooks/useAvailableComponentInstanceIdOrThrow';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { ViewType } from '@/views/types/ViewType';
import { styled } from '@linaria/react';
import { useState } from 'react';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledContainer = styled.div<{ $isCompact: boolean }>`
  --record-list-control-inset: ${({ $isCompact }) =>
    $isCompact ? '0px' : themeCssVariables.spacing[3]};

  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  height: 100%;
  min-width: 0;
  padding: ${({ $isCompact }) =>
    $isCompact ? themeCssVariables.spacing[2] : '0'};
  padding-left: ${({ $isCompact }) =>
    $isCompact ? themeCssVariables.spacing[1] : '0'};
  width: 100%;
`;

export const RecordList = () => {
  const recordListId = useAvailableComponentInstanceIdOrThrow(
    RecordListComponentInstanceContext,
  );

  const hasRecordGroups = useAtomComponentSelectorValue(
    hasRecordGroupsComponentSelector,
  );
  const recordIndexIsCompact = useAtomComponentStateValue(
    recordIndexIsCompactComponentState,
  );

  const [containerElement, setContainerElement] =
    useState<HTMLDivElement | null>(null);

  return (
    <StyledContainer
      ref={setContainerElement}
      $isCompact={recordIndexIsCompact}
      data-click-outside-id={getRecordListClickOutsideId({ recordListId })}
    >
      <RecordListResponsiveFieldsEffect containerElement={containerElement} />
      <RecordSelectionEscapeHotkeyEffect />
      <RecordListHotkeyEffect />
      <RecordListScrollToFocusedRowEffect />
      <RecordListRowFocusClickOutsideEffect />
      <RecordListRowFocusUnmountCleanupEffect />
      <RecordListSSESubscribeEffect />
      <RecordIndexRemoveSortingModal />
      <RecordGroupTabsPortalProvider>
        <RecordListFieldTooltip>
          <ScrollWrapper
            componentInstanceId={`scroll-wrapper-record-list-${recordListId}`}
            defaultEnableXScroll={false}
          >
            <RecordListDragDropProvider>
              <RecordGroupTabs
                viewType={ViewType.LIST}
                dndType={RECORD_LIST_ROW_DND_TYPE}
              />
              {hasRecordGroups ? (
                <RecordListRecordGroupsBody />
              ) : (
                <RecordListBody />
              )}
            </RecordListDragDropProvider>
            <RecordIndexScrollRestoration />
          </ScrollWrapper>
        </RecordListFieldTooltip>
      </RecordGroupTabsPortalProvider>
    </StyledContainer>
  );
};
