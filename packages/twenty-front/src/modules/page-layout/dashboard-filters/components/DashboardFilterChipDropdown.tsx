import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import {
  type ComponentProps,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { type RecordFilterOperand } from 'twenty-shared/types';
import {
  getPageLayoutFilterOperands,
  isDefined,
  isRecordFilterOperandExpectingValue,
} from 'twenty-shared/utils';

import { RecordFilterChipOperandMenu } from '@/object-record/record-filter/components/RecordFilterChipOperandMenu';
import { useRecordFilterChipMenus } from '@/object-record/record-filter/hooks/useRecordFilterChipMenus';
import { type RecordFilterChipSegment } from '@/object-record/record-filter/types/RecordFilterChipSegment';
import { getEmptyRecordFilterChipInput } from '@/object-record/record-filter/utils/getEmptyRecordFilterChipInput';
import { DashboardFilterBarChip } from '@/page-layout/dashboard-filters/components/DashboardFilterBarChip';
import { DashboardFilterDefaultValueField } from '@/page-layout/dashboard-filters/components/DashboardFilterDefaultValueField';
import { DashboardFilterMenu } from '@/page-layout/dashboard-filters/components/DashboardFilterMenu';
import { useSetDashboardFilterValue } from '@/page-layout/dashboard-filters/hooks/useSetDashboardFilterValue';
import { type DashboardFilterChipPlacement } from '@/page-layout/dashboard-filters/types/DashboardFilterChipPlacement';
import { getDashboardFilterValueInputId } from '@/page-layout/dashboard-filters/utils/getDashboardFilterValueInputId';
import { type DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import {
  type PageLayoutFilter,
  type PageLayoutFilterDefaultValue,
} from '~/generated-metadata/graphql';

type DashboardFilterChipDropdownProps = {
  placement: DashboardFilterChipPlacement;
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
  placement,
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
  const { setDashboardFilterValue } = useSetDashboardFilterValue();

  const valueDropdownId = `dashboard-filter-${placement}-${filter.id}`;
  const operandDropdownId = `${valueDropdownId}-operand`;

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

  const operands = getPageLayoutFilterOperands(filter.type);
  const hasOperandMenu = operands.length > 1;
  const isValueExpected = isRecordFilterOperandExpectingValue(
    filterValue.operand,
  );
  const displayedValueInput = isValueExpected ? valueInput : undefined;
  const hasValueMenu = isDefined(children) && isValueExpected;

  const getOpenedSegment = (): RecordFilterChipSegment | undefined => {
    if (openMenuDropdownId === valueDropdownId) {
      return 'value';
    }

    return openMenuDropdownId === operandDropdownId ? 'operand' : undefined;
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

  const getOperandMenuFinalFocus = () => {
    if (getIsMenuOpen(valueDropdownId)) {
      return false;
    }

    return (
      getEmptyRecordFilterChipInput(
        getDashboardFilterValueInputId(filter.id, placement),
      ) ?? menuAnchorElement
    );
  };

  return (
    <>
      {placement === 'settings' ? (
        <DashboardFilterDefaultValueField
          ref={setChipElement}
          operand={filterValue.operand}
          isOperandEditable={hasOperandMenu}
          valueLabel={valueLabel}
          valueInput={displayedValueInput}
          onSegmentClick={handleSegmentClick}
        />
      ) : (
        <DashboardFilterBarChip
          ref={setChipElement}
          valueSegmentRef={valueSegmentRef}
          filter={filter}
          operand={filterValue.operand}
          isOperandEditable={hasOperandMenu}
          valueLabel={
            hasValueMenu && !isNonEmptyString(valueLabel) ? t`Any` : valueLabel
          }
          valueInput={displayedValueInput}
          openedSegment={getOpenedSegment()}
          onSegmentClick={handleSegmentClick}
          closeMenus={closeMenus}
        />
      )}
      {hasOperandMenu && (
        <DashboardFilterMenu
          dropdownId={operandDropdownId}
          type="picker"
          anchor={menuAnchorElement}
          finalFocus={getOperandMenuFinalFocus}
          width={GenericDropdownContentWidth.Large}
          aria-label={t`${filter.label} conditions`}
          placement={placement}
          isChipPress={isChipPress}
        >
          <RecordFilterChipOperandMenu
            operands={operands}
            selectedOperand={filterValue.operand}
            onOperandSelect={handleOperandSelect}
          />
        </DashboardFilterMenu>
      )}
      {hasValueMenu && (
        <DashboardFilterMenu
          dropdownId={valueDropdownId}
          type={dropdownType}
          anchor={menuAnchorElement}
          finalFocus={() => menuAnchorElement}
          width={contentWidth}
          aria-label={filter.label}
          placement={placement}
          isChipPress={isChipPress}
        >
          {children}
        </DashboardFilterMenu>
      )}
    </>
  );
};
