import { styled } from '@linaria/react';
import { type ReactNode, useMemo } from 'react';

import { useObjectNameSingularFromPlural } from '@/object-metadata/hooks/useObjectNameSingularFromPlural';
import { ObjectFilterDropdownComponentInstanceContext } from '@/object-record/object-filter-dropdown/states/contexts/ObjectFilterDropdownComponentInstanceContext';
import { useHandleToggleTrashColumnFilter } from '@/object-record/record-index/hooks/useHandleToggleTrashColumnFilter';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { AdvancedFilterDropdownButton } from '@/views/advanced-filter-chip/components/AdvancedFilterDropdownButton';
import { ViewBarDetailsAddFilterButton } from '@/views/components/ViewBarDetailsAddFilterButton';
import { getViewBarAddFilterDropdownId } from '@/views/utils/getViewBarAddFilterDropdownId';
import { EditableSortChip } from '@/views/editable-chip/components/EditableSortChip';

import { currentRecordFiltersComponentState } from '@/object-record/record-filter/states/currentRecordFiltersComponentState';
import { currentRecordSortsComponentState } from '@/object-record/record-sort/states/currentRecordSortsComponentState';
import { SoftDeleteFilterChip } from '@/views/components/SoftDeleteFilterChip';
import { ViewBarChangeMark } from '@/views/components/ViewBarChangeMark';
import { ViewPresetFilterChip } from '@/views/components/ViewPresetFilterChip';
import { useApplyCurrentViewFiltersToCurrentRecordFilters } from '@/views/hooks/useApplyCurrentViewFiltersToCurrentRecordFilters';
import { useApplyCurrentViewSortsToCurrentRecordSorts } from '@/views/hooks/useApplyCurrentViewSortsToCurrentRecordSorts';
import { useAreViewFiltersDifferentFromRecordFilters } from '@/views/hooks/useAreViewFiltersDifferentFromRecordFilters';
import { useAreViewSortsDifferentFromRecordSorts } from '@/views/hooks/useAreViewSortsDifferentFromRecordSorts';
import { useIsAllViewsEnabled } from '@/views/hooks/useIsAllViewsEnabled';
import { useGetCurrentViewOnly } from '@/views/hooks/useGetCurrentViewOnly';

import { currentRecordFilterGroupsComponentState } from '@/object-record/record-filter-group/states/currentRecordFilterGroupsComponentState';
import { useCheckIsSoftDeleteFilter } from '@/object-record/record-filter/hooks/useCheckIsSoftDeleteFilter';
import { anyFieldFilterValueComponentState } from '@/object-record/record-filter/states/anyFieldFilterValueComponentState';
import { isDropdownOpenComponentState } from '@/ui/layout/dropdown/states/isDropdownOpenComponentState';
import { ScrollWrapper } from '@/ui/utilities/scroll/components/ScrollWrapper';
import { HIDDEN_SCROLLBAR_CSS } from '@/ui/utilities/scroll/styles/HiddenScrollbarCSS';
import { AnyFieldSearchDropdownButton } from '@/views/components/AnyFieldSearchDropdownButton';
import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { getAnyFieldSearchDropdownId } from '@/views/utils/getAnyFieldSearchDropdownId';
import { EditableFilterDropdownButton } from '@/views/editable-chip/components/EditableFilterDropdownButton';
import { getEditableChipObjectFilterDropdownComponentInstanceId } from '@/views/editable-chip/utils/getEditableChipObjectFilterDropdownComponentInstanceId';
import { useHasFiltersInQueryParams } from '@/views/hooks/internal/useHasFiltersInQueryParams';
import { useApplyCurrentViewAnyFieldFilterToAnyFieldFilter } from '@/views/hooks/useApplyCurrentViewAnyFieldFilterToAnyFieldFilter';
import { useApplyCurrentViewFilterGroupsToCurrentRecordFilterGroups } from '@/views/hooks/useApplyCurrentViewFilterGroupsToCurrentRecordFilterGroups';
import { useAreViewFilterGroupsDifferentFromRecordFilterGroups } from '@/views/hooks/useAreViewFilterGroupsDifferentFromRecordFilterGroups';
import { useIsViewAnyFieldFilterDifferentFromCurrentAnyFieldFilter } from '@/views/hooks/useIsViewAnyFieldFilterDifferentFromCurrentAnyFieldFilter';
import { isViewBarExpandedComponentState } from '@/views/states/isViewBarExpandedComponentState';
import { areViewFiltersDifferentFromRecordFilters } from '@/views/utils/areViewFiltersDifferentFromRecordFilters';
import { isRecordFilterChangedFromView } from '@/views/utils/isRecordFilterChangedFromView';
import { isRecordSortChangedFromView } from '@/views/utils/isRecordSortChangedFromView';
import { isNonEmptyArray, isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';
import { LightButton } from 'twenty-ui/components/input';
import { themeCssVariables } from 'twenty-ui/theme';
import { useLingui } from '@lingui/react/macro';

export type ViewBarDetailsProps = {
  hasFilterButton?: boolean;
  rightComponent?: ReactNode;
  viewBarId: string;
  objectNamePlural: string;
};

const StyledBar = styled.div`
  align-items: center;
  border-top: 1px solid ${themeCssVariables.border.color.light};
  box-sizing: border-box;
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  min-height: ${themeCssVariables.spacing[10]};
  padding-bottom: ${themeCssVariables.spacing[1]};
  padding-top: ${themeCssVariables.spacing[1]};
  z-index: 4;
`;

const StyledChipContainer = styled.div`
  align-items: center;
  display: flex;
  flex-direction: row;
  gap: ${themeCssVariables.spacing[2]};
  padding-block: ${themeCssVariables.spacing[1]};
  z-index: 1;
`;

const StyledActionButtonContainer = styled.div`
  display: flex;
  flex-direction: row;
  gap: ${themeCssVariables.spacing[2]};
`;

const StyledFilterContainer = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[1]};
  margin-block: calc(-1 * ${themeCssVariables.spacing[1]});

  overflow-x: hidden;
`;

const StyledChipScrollWrapper = styled(ScrollWrapper)`
  ${HIDDEN_SCROLLBAR_CSS}
`;

const StyledSeparatorContainer = styled.div`
  align-items: flex-start;
  align-self: stretch;
  display: flex;
  padding-bottom: ${themeCssVariables.spacing[2]};
  padding-left: ${themeCssVariables.spacing[1]};
  padding-right: ${themeCssVariables.spacing[1]};
  padding-top: ${themeCssVariables.spacing[2]};
`;

const StyledSeparator = styled.div`
  align-self: stretch;
  background: ${themeCssVariables.background.quaternary};
  width: 1px;
`;

const StyledAddFilterContainer = styled.div`
  flex-shrink: 0;
  z-index: 5;
`;

export const ViewBarDetails = ({
  hasFilterButton = false,
  rightComponent,
  viewBarId,
  objectNamePlural,
}: ViewBarDetailsProps) => {
  const { t } = useLingui();
  const { recordIndexId } = useRecordIndexContextOrThrow();

  const isViewBarExpanded = useAtomComponentStateValue(
    isViewBarExpandedComponentState,
  );

  const { hasFiltersQueryParams } = useHasFiltersInQueryParams();

  const currentRecordFilterGroups = useAtomComponentStateValue(
    currentRecordFilterGroupsComponentState,
    viewBarId,
  );

  const currentRecordFilters = useAtomComponentStateValue(
    currentRecordFiltersComponentState,
    viewBarId,
  );

  const currentRecordSorts = useAtomComponentStateValue(
    currentRecordSortsComponentState,
    viewBarId,
  );

  const anyFieldFilterValue = useAtomComponentStateValue(
    anyFieldFilterValueComponentState,
    viewBarId,
  );

  const { objectNameSingular } = useObjectNameSingularFromPlural({
    objectNamePlural: objectNamePlural,
  });
  const { toggleSoftDeleteFilterState } = useHandleToggleTrashColumnFilter({
    objectNameSingular: objectNameSingular,
    viewBarId: viewBarId,
  });

  const { viewFilterGroupsAreDifferentFromRecordFilterGroups } =
    useAreViewFilterGroupsDifferentFromRecordFilterGroups();

  const { viewFiltersAreDifferentFromRecordFilters } =
    useAreViewFiltersDifferentFromRecordFilters();

  const { viewSortsAreDifferentFromRecordSorts } =
    useAreViewSortsDifferentFromRecordSorts();

  const { viewAnyFieldFilterDifferentFromCurrentAnyFieldFilter } =
    useIsViewAnyFieldFilterDifferentFromCurrentAnyFieldFilter();

  const { isSeeDeletedRecordsFilter } = useCheckIsSoftDeleteFilter();

  const allSoftDeletedRecordsFilter = currentRecordFilters.find(
    (recordFilter) => isSeeDeletedRecordsFilter(recordFilter),
  );

  const recordFilters = useMemo(() => {
    return currentRecordFilters.filter(
      (recordFilter) =>
        !recordFilter.recordFilterGroupId &&
        !isSeeDeletedRecordsFilter(recordFilter),
    );
  }, [currentRecordFilters, isSeeDeletedRecordsFilter]);

  const { applyCurrentViewFilterGroupsToCurrentRecordFilterGroups } =
    useApplyCurrentViewFilterGroupsToCurrentRecordFilterGroups();

  const { applyCurrentViewFiltersToCurrentRecordFilters } =
    useApplyCurrentViewFiltersToCurrentRecordFilters();

  const { applyCurrentViewAnyFieldFilterToAnyFieldFilter } =
    useApplyCurrentViewAnyFieldFilterToAnyFieldFilter();

  const { applyCurrentViewSortsToCurrentRecordSorts } =
    useApplyCurrentViewSortsToCurrentRecordSorts();

  const handleCancelClick = () => {
    applyCurrentViewFilterGroupsToCurrentRecordFilterGroups();
    applyCurrentViewFiltersToCurrentRecordFilters();
    applyCurrentViewSortsToCurrentRecordSorts();
    applyCurrentViewAnyFieldFilterToAnyFieldFilter();
    toggleSoftDeleteFilterState(false);
  };

  const shouldShowAdvancedFilterDropdownButton =
    currentRecordFilterGroups.length > 0;

  const isDropdownOpen = useAtomComponentStateValue(
    isDropdownOpenComponentState,
    getAnyFieldSearchDropdownId(recordIndexId),
  );

  // oxlint-disable-next-line twenty/matching-state-variable
  const isAddFilterMenuOpen = useAtomComponentStateValue(
    isDropdownOpenComponentState,
    getViewBarAddFilterDropdownId(recordIndexId),
  );

  const canResetView =
    (viewFiltersAreDifferentFromRecordFilters ||
      viewSortsAreDifferentFromRecordSorts ||
      viewFilterGroupsAreDifferentFromRecordFilterGroups ||
      viewAnyFieldFilterDifferentFromCurrentAnyFieldFilter) &&
    !hasFiltersQueryParams;

  const shouldShowAnyFieldSearchChip =
    isNonEmptyString(anyFieldFilterValue) || isDropdownOpen;

  const { currentView } = useGetCurrentViewOnly();

  const currentViewPresetFilter = currentView?.presetFilter;

  const isAllViewsEnabled = useIsAllViewsEnabled(objectNameSingular);
  const canMarkChanges = isAllViewsEnabled && canResetView;

  const viewFilters = currentView?.viewFilters ?? [];
  const viewSorts = currentView?.viewSorts ?? [];

  const isAdvancedFilterChanged =
    viewFilterGroupsAreDifferentFromRecordFilterGroups ||
    areViewFiltersDifferentFromRecordFilters({
      viewFilters: viewFilters.filter(({ viewFilterGroupId }) =>
        isDefined(viewFilterGroupId),
      ),
      recordFilters: currentRecordFilters.filter(({ recordFilterGroupId }) =>
        isDefined(recordFilterGroupId),
      ),
    });

  const shouldExpandViewBar =
    isDefined(currentViewPresetFilter) ||
    shouldShowAnyFieldSearchChip ||
    isAddFilterMenuOpen ||
    viewFiltersAreDifferentFromRecordFilters ||
    viewSortsAreDifferentFromRecordSorts ||
    viewFilterGroupsAreDifferentFromRecordFilterGroups ||
    viewAnyFieldFilterDifferentFromCurrentAnyFieldFilter ||
    ((currentRecordSorts.length > 0 ||
      currentRecordFilters.length > 0 ||
      currentRecordFilterGroups.length > 0) &&
      isViewBarExpanded);

  if (!shouldExpandViewBar) {
    return null;
  }

  return (
    <StyledBar>
      <StyledFilterContainer>
        <StyledChipScrollWrapper
          componentInstanceId={viewBarId}
          defaultEnableYScroll={false}
        >
          <StyledChipContainer>
            {isDefined(allSoftDeletedRecordsFilter) && (
              <ViewBarChangeMark
                key={allSoftDeletedRecordsFilter.fieldMetadataId}
                isChanged={
                  canMarkChanges &&
                  isRecordFilterChangedFromView({
                    recordFilter: allSoftDeletedRecordsFilter,
                    viewFilters,
                  })
                }
              >
                <SoftDeleteFilterChip
                  recordFilter={allSoftDeletedRecordsFilter}
                  viewBarId={viewBarId}
                />
              </ViewBarChangeMark>
            )}
            {isDefined(allSoftDeletedRecordsFilter) && (
              <StyledSeparatorContainer>
                <StyledSeparator />
              </StyledSeparatorContainer>
            )}
            {currentRecordSorts.map((recordSort) => (
              <ViewBarChangeMark
                key={recordSort.fieldMetadataId}
                isChanged={
                  canMarkChanges &&
                  isRecordSortChangedFromView({ recordSort, viewSorts })
                }
              >
                <EditableSortChip recordSort={recordSort} />
              </ViewBarChangeMark>
            ))}
            {(isDefined(currentViewPresetFilter) ||
              isNonEmptyArray(recordFilters)) &&
              isNonEmptyArray(currentRecordSorts) && (
                <StyledSeparatorContainer>
                  <StyledSeparator />
                </StyledSeparatorContainer>
              )}
            {isDefined(currentViewPresetFilter) && (
              <ViewPresetFilterChip presetFilter={currentViewPresetFilter} />
            )}
            {shouldShowAnyFieldSearchChip && (
              <ViewBarChangeMark
                isChanged={
                  canMarkChanges &&
                  viewAnyFieldFilterDifferentFromCurrentAnyFieldFilter
                }
              >
                <AnyFieldSearchDropdownButton />
              </ViewBarChangeMark>
            )}
            {shouldShowAdvancedFilterDropdownButton && (
              <ViewBarChangeMark
                isChanged={canMarkChanges && isAdvancedFilterChanged}
              >
                <AdvancedFilterDropdownButton />
              </ViewBarChangeMark>
            )}
            {recordFilters.map((recordFilter) => (
              <ObjectFilterDropdownComponentInstanceContext.Provider
                key={recordFilter.id}
                value={{
                  instanceId:
                    getEditableChipObjectFilterDropdownComponentInstanceId({
                      recordFilterId: recordFilter.id,
                    }),
                }}
              >
                <ViewBarChangeMark
                  isChanged={
                    canMarkChanges &&
                    isRecordFilterChangedFromView({ recordFilter, viewFilters })
                  }
                >
                  <EditableFilterDropdownButton recordFilter={recordFilter} />
                </ViewBarChangeMark>
              </ObjectFilterDropdownComponentInstanceContext.Provider>
            ))}
            {hasFilterButton && (
              <StyledAddFilterContainer>
                <ViewBarDetailsAddFilterButton />
              </StyledAddFilterContainer>
            )}
          </StyledChipContainer>
        </StyledChipScrollWrapper>
      </StyledFilterContainer>
      <StyledActionButtonContainer>
        {canResetView && (
          <LightButton
            emphasis="subtle"
            data-testid="cancel-button"
            onClick={handleCancelClick}
          >{t`Reset`}</LightButton>
        )}
        {rightComponent}
      </StyledActionButtonContainer>
    </StyledBar>
  );
};
