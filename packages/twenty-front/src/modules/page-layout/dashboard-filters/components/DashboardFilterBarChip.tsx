import { type ComponentProps } from 'react';
import { useIcons } from 'twenty-ui/icon/provider';

import { RecordFilterChip } from '@/object-record/record-filter/components/RecordFilterChip';
import { useOpenDashboardFilterSettings } from '@/page-layout/dashboard-filters/hooks/useOpenDashboardFilterSettings';
import { useResetDashboardFilters } from '@/page-layout/dashboard-filters/hooks/useResetDashboardFilters';
import { getDashboardFilterIcon } from '@/page-layout/dashboard-filters/utils/getDashboardFilterIcon';
import { useIsPageLayoutInEditMode } from '@/page-layout/hooks/useIsPageLayoutInEditMode';
import { type PageLayoutFilter } from '~/generated-metadata/graphql';

type DashboardFilterBarChipProps = Pick<
  ComponentProps<typeof RecordFilterChip>,
  | 'operand'
  | 'isOperandEditable'
  | 'valueLabel'
  | 'valueInput'
  | 'openedSegment'
  | 'onSegmentClick'
  | 'valueSegmentRef'
  | 'ref'
> & {
  filter: Pick<PageLayoutFilter, 'id' | 'type' | 'label' | 'icon'>;
  closeMenus: () => void;
};

export const DashboardFilterBarChip = ({
  filter,
  operand,
  isOperandEditable,
  valueLabel,
  valueInput,
  openedSegment,
  onSegmentClick,
  closeMenus,
  valueSegmentRef,
  ref,
}: DashboardFilterBarChipProps) => {
  const { getIcon } = useIcons();
  const isPageLayoutInEditMode = useIsPageLayoutInEditMode();
  const { openDashboardFilterSettings } = useOpenDashboardFilterSettings();
  const { resettableFilterCount, resetDashboardFilters } =
    useResetDashboardFilters([filter.id]);

  const FilterIcon = getDashboardFilterIcon({ filter, getIcon });

  const handleCustomize = () =>
    openDashboardFilterSettings({
      filterId: filter.id,
      label: filter.label,
      Icon: FilterIcon,
    });

  const handleReset = () => {
    closeMenus();
    resetDashboardFilters();
  };

  return (
    <RecordFilterChip
      ref={ref}
      valueSegmentRef={valueSegmentRef}
      fieldLabel={filter.label}
      isFieldEditable={false}
      operand={operand}
      isOperandEditable={isOperandEditable}
      valueLabel={valueLabel}
      valueInput={valueInput}
      Icon={FilterIcon}
      openedSegment={openedSegment}
      onSegmentClick={onSegmentClick}
      onCustomize={isPageLayoutInEditMode ? handleCustomize : undefined}
      onReset={resettableFilterCount > 0 ? handleReset : undefined}
    />
  );
};
