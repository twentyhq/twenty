import { DashboardFilterDefaultValueField } from '@/page-layout/dashboard-filters/components/DashboardFilterDefaultValueField';
import { DashboardFilterChipPlacementContext } from '@/page-layout/dashboard-filters/contexts/DashboardFilterChipPlacementContext';
import { useRecordFilterChipMenus } from '@/object-record/record-filter/hooks/useRecordFilterChipMenus';
import { getEmptyRecordFilterChipInput } from '@/object-record/record-filter/utils/getEmptyRecordFilterChipInput';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import {
  type ComponentProps,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  useContext,
} from 'react';
import { type RecordFilterOperand } from 'twenty-shared/types';
import {
  getPageLayoutFilterOperands,
  isDefined,
  isRecordFilterOperandExpectingValue,
} from 'twenty-shared/utils';
import { type DropdownDismissEvent } from 'twenty-ui/components/navigation';
import { useIcons } from 'twenty-ui/icon/provider';

import { getOperandSegmentLabel } from '@/object-record/object-filter-dropdown/utils/getOperandSegmentLabel';
import { useOperandTimeZoneAbbreviation } from '@/object-record/record-filter/hooks/useOperandTimeZoneAbbreviation';
import { RecordFilterChip } from '@/object-record/record-filter/components/RecordFilterChip';
import { RecordFilterChipOperandMenu } from '@/object-record/record-filter/components/RecordFilterChipOperandMenu';
import { type RecordFilterChipSegment } from '@/object-record/record-filter/types/RecordFilterChipSegment';
import { useResetDashboardFilters } from '@/page-layout/dashboard-filters/hooks/useResetDashboardFilters';
import { useSetDashboardFilterValue } from '@/page-layout/dashboard-filters/hooks/useSetDashboardFilterValue';
import { useOpenDashboardFilterSettings } from '@/page-layout/dashboard-filters/hooks/useOpenDashboardFilterSettings';
import { getDashboardFilterIcon } from '@/page-layout/dashboard-filters/utils/getDashboardFilterIcon';
import { getDashboardFilterValueInputId } from '@/page-layout/dashboard-filters/utils/getDashboardFilterValueInputId';
import { useIsPageLayoutInEditMode } from '@/page-layout/hooks/useIsPageLayoutInEditMode';
import { SIDE_PANEL_CLICK_OUTSIDE_ID } from '@/side-panel/constants/SidePanelClickOutsideId';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import {
  type PageLayoutFilter,
  type PageLayoutFilterDefaultValue,
} from '~/generated-metadata/graphql';

type DashboardFilterChipDropdownProps = {
  filter: Pick<PageLayoutFilter, 'id' | 'type' | 'label' | 'icon'>;
  filterValue: PageLayoutFilterDefaultValue;
  valueLabel?: string;
  valueInput?: ReactNode;
  getValueForOperand?: (operand: RecordFilterOperand) => string;
  dropdownType?: 'picker' | 'panel';
  contentWidth?: ComponentProps<typeof DropdownContent>['width'];
  children?: ReactNode;
};

export const DashboardFilterChipDropdown = ({
  filter,
  filterValue,
  valueLabel = '',
  valueInput,
  getValueForOperand = (operand) =>
    isRecordFilterOperandExpectingValue(operand) ? filterValue.value : '',
  dropdownType = 'picker',
  contentWidth = GenericDropdownContentWidth.ExtraLarge,
  children,
}: DashboardFilterChipDropdownProps) => {
  const { t } = useLingui();
  const { getIcon } = useIcons();
  const isPageLayoutInEditMode = useIsPageLayoutInEditMode();
  const { openDashboardFilterSettings } = useOpenDashboardFilterSettings();
  const { setDashboardFilterValue } = useSetDashboardFilterValue();
  const timeZoneAbbreviation = useOperandTimeZoneAbbreviation();

  const placement = useContext(DashboardFilterChipPlacementContext);
  const valueDropdownId = `dashboard-filter-${placement}-${filter.id}`;
  const operandDropdownId = `${valueDropdownId}-operand`;
  const valueInputId = getDashboardFilterValueInputId(filter.id, placement);

  const {
    menuAnchorElement,
    setChipElement,
    setSegmentElement,
    valueSegmentRef,
    openMenuDropdownId,
    getIsMenuOpen,
    openMenu,
    closeMenus,
    isChipPress,
  } = useRecordFilterChipMenus([valueDropdownId, operandDropdownId]);

  const getOpenedSegment = (): RecordFilterChipSegment | undefined => {
    if (openMenuDropdownId === valueDropdownId) {
      return 'value';
    }

    return openMenuDropdownId === operandDropdownId ? 'operand' : undefined;
  };

  const { resettableFilterCount, resetDashboardFilters } =
    useResetDashboardFilters([filter.id]);

  const FilterIcon = getDashboardFilterIcon({ filter, getIcon });
  const operands = getPageLayoutFilterOperands(filter.type);
  const hasOperandMenu = operands.length > 1;
  const operandLabel = getOperandSegmentLabel({
    operand: filterValue.operand,
    timeZoneAbbreviation,
  });
  const isValueExpected = isRecordFilterOperandExpectingValue(
    filterValue.operand,
  );
  const displayedValueInput = isValueExpected ? valueInput : undefined;
  const hasValueMenu = isDefined(children) && isValueExpected;

  const openFilterSettings = () =>
    openDashboardFilterSettings({
      filterId: filter.id,
      label: filter.label,
      Icon: FilterIcon,
    });

  const handleReset = () => {
    closeMenus();
    resetDashboardFilters();
  };

  const handleSegmentClick = (
    segment: RecordFilterChipSegment,
    event: MouseEvent<HTMLElement> | KeyboardEvent<HTMLElement>,
  ) => {
    const dropdownId =
      segment === 'operand' ? operandDropdownId : valueDropdownId;

    if (getIsMenuOpen(dropdownId)) {
      closeMenus();
      return;
    }

    setSegmentElement(event.currentTarget);
    openMenu(dropdownId);
  };

  const handleOperandSelect = (operand: RecordFilterOperand) => {
    if (operand === filterValue.operand) {
      closeMenus();
      return;
    }

    setDashboardFilterValue({
      filterId: filter.id,
      value: { operand, value: getValueForOperand(operand) },
    });

    if (isRecordFilterOperandExpectingValue(operand) && isDefined(children)) {
      openMenu(valueDropdownId);
    } else {
      closeMenus();
    }
  };

  const handleInteractOutside = (event: DropdownDismissEvent) => {
    const isEditedFromSidePanel =
      placement === 'bar' &&
      isPageLayoutInEditMode &&
      isDefined(
        event.target?.closest(
          `[data-click-outside-id="${SIDE_PANEL_CLICK_OUTSIDE_ID}"]`,
        ),
      );

    if (isChipPress(event) || isEditedFromSidePanel) {
      event.preventDefault();
    }
  };

  const getOperandMenuFinalFocus = () =>
    getEmptyRecordFilterChipInput(valueInputId) ?? true;

  return (
    <>
      {placement === 'settings' ? (
        <DashboardFilterDefaultValueField
          ref={setChipElement}
          operandLabel={operandLabel}
          isOperandEditable={hasOperandMenu}
          valueLabel={valueLabel}
          valueInput={displayedValueInput}
          isValueExpected={isValueExpected}
          onSegmentClick={handleSegmentClick}
        />
      ) : (
        <RecordFilterChip
          ref={setChipElement}
          valueSegmentRef={valueSegmentRef}
          fieldLabel={filter.label}
          isFieldEditable={false}
          isOperandEditable={hasOperandMenu}
          operand={filterValue.operand}
          valueLabel={
            hasValueMenu && !isNonEmptyString(valueLabel) ? t`Any` : valueLabel
          }
          valueInput={displayedValueInput}
          Icon={FilterIcon}
          onSegmentClick={handleSegmentClick}
          openedSegment={getOpenedSegment()}
          onCustomize={isPageLayoutInEditMode ? openFilterSettings : undefined}
          onReset={resettableFilterCount > 0 ? handleReset : undefined}
        />
      )}
      {hasOperandMenu && (
        <DropdownRoot
          dropdownId={operandDropdownId}
          type="picker"
          onInteractOutside={handleInteractOutside}
        >
          <DropdownContent
            anchor={menuAnchorElement}
            sideOffset={8}
            finalFocus={getOperandMenuFinalFocus}
            width={GenericDropdownContentWidth.Large}
            aria-label={t`${filter.label} conditions`}
          >
            <RecordFilterChipOperandMenu
              operands={operands}
              selectedOperand={filterValue.operand}
              onOperandSelect={handleOperandSelect}
            />
          </DropdownContent>
        </DropdownRoot>
      )}
      {hasValueMenu && (
        <DropdownRoot
          dropdownId={valueDropdownId}
          type={dropdownType}
          onInteractOutside={handleInteractOutside}
        >
          <DropdownContent
            anchor={menuAnchorElement}
            sideOffset={8}
            width={contentWidth}
            aria-label={filter.label}
          >
            {children}
          </DropdownContent>
        </DropdownRoot>
      )}
    </>
  );
};
