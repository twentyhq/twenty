import { AdvancedFilterContext } from '@/object-record/advanced-filter/states/context/AdvancedFilterContext';
import { dashboardDraftDateFiltersComponentSelector } from '@/page-layout/dashboard-filters/states/selectors/dashboardDraftDateFiltersComponentSelector';
import { pageLayoutEditingWidgetIdComponentState } from '@/page-layout/states/pageLayoutEditingWidgetIdComponentState';
import { ChartDashboardDateFilterCreateForm } from '@/side-panel/pages/page-layout/components/ChartDashboardDateFilterCreateForm';
import { ChartDashboardDateFilterPickerTrigger } from '@/side-panel/pages/page-layout/components/ChartDashboardDateFilterPickerTrigger';
import { useConnectChartDashboardDateFilter } from '@/side-panel/pages/page-layout/hooks/useConnectChartDashboardDateFilter';
import { usePageLayoutSidePanelTarget } from '@/side-panel/pages/page-layout/hooks/usePageLayoutSidePanelTarget';
import { chartDashboardDateFilterNewNameComponentFamilyState } from '@/side-panel/pages/page-layout/states/chartDashboardDateFilterNewNameComponentFamilyState';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useSetAtomComponentFamilyState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentFamilyState';
import { useLingui } from '@lingui/react/macro';
import { useContext, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconCalendarEvent, IconFilter } from 'twenty-ui/icon';

const CHART_DASHBOARD_DATE_FILTER_PICKER_SIDE_OFFSET = 4;

type ChartDashboardDateFilterPickerProps = {
  dropdownId: string;
  fieldMetadataId: string;
  selectedFilterId?: string;
  isAttachedToInput?: boolean;
  recordFilterId?: string;
};

export const ChartDashboardDateFilterPicker = ({
  dropdownId,
  fieldMetadataId,
  selectedFilterId,
  isAttachedToInput = true,
  recordFilterId,
}: ChartDashboardDateFilterPickerProps) => {
  const { t } = useLingui();
  const { pageLayoutId } = usePageLayoutSidePanelTarget();
  const { objectMetadataItem } = useContext(AdvancedFilterContext);
  const dateFilters = useAtomComponentSelectorValue(
    dashboardDraftDateFiltersComponentSelector,
    pageLayoutId,
  );
  const pageLayoutEditingWidgetId = useAtomComponentStateValue(
    pageLayoutEditingWidgetIdComponentState,
    pageLayoutId,
  );
  const setChartDashboardDateFilterNewName = useSetAtomComponentFamilyState(
    chartDashboardDateFilterNewNameComponentFamilyState,
    dropdownId,
    pageLayoutId,
  );
  const { connectChartDashboardDateFilter } =
    useConnectChartDashboardDateFilter();
  const [search, setSearch] = useState('');

  const fieldMetadataItem = objectMetadataItem.fields.find(
    ({ id }) => id === fieldMetadataId,
  );

  if (!isDefined(fieldMetadataItem)) {
    return null;
  }

  const fieldLabel = fieldMetadataItem.label;
  const visibleDateFilters = dateFilters.filter(
    ({ id, label, bindings }) =>
      (id === selectedFilterId ||
        !bindings.some(
          ({ pageLayoutWidgetId }) =>
            pageLayoutWidgetId === pageLayoutEditingWidgetId,
        )) &&
      label.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()),
  );

  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      return;
    }

    setSearch('');
    setChartDashboardDateFilterNewName(fieldLabel);
  };

  return (
    <DropdownRoot
      dropdownId={dropdownId}
      type="picker"
      onOpenChange={handleOpenChange}
    >
      <ChartDashboardDateFilterPickerTrigger
        isAttachedToInput={isAttachedToInput}
      />
      <DropdownContent
        align="end"
        sideOffset={CHART_DASHBOARD_DATE_FILTER_PICKER_SIDE_OFFSET}
        width={GenericDropdownContentWidth.ExtraLarge}
      >
        <Dropdown.Page id="root">
          <Dropdown.Header>
            <Dropdown.Title>{t`Dashboard filters`}</Dropdown.Title>
            <Dropdown.Close aria-label={t`Close`} />
          </Dropdown.Header>
          <Dropdown.Search
            autoFocus
            placeholder={t`Search filters`}
            aria-label={t`Search filters`}
            value={search}
            onValueChange={setSearch}
          />
          <Dropdown.Separator />
          <Dropdown.Section scrollable>
            {visibleDateFilters.map(({ id, label }) => (
              <Dropdown.OptionItem
                key={id}
                selected={id === selectedFilterId}
                onSelect={() =>
                  connectChartDashboardDateFilter({
                    dropdownId,
                    filterId: id,
                    label,
                    fieldMetadataId,
                    selectedFilterId,
                    recordFilterId,
                  })
                }
                startIcon={<IconCalendarEvent />}
              >
                {label}
              </Dropdown.OptionItem>
            ))}
            <Dropdown.ActionItem
              page="create"
              startIcon={<IconFilter />}
              onClick={() => setChartDashboardDateFilterNewName(fieldLabel)}
            >
              {t`New dashboard filter`}
            </Dropdown.ActionItem>
          </Dropdown.Section>
        </Dropdown.Page>
        <Dropdown.Page id="create" type="panel">
          <Dropdown.Header>
            <Dropdown.Back aria-label={t`Back to dashboard filters`}>
              {t`New dashboard filter`}
            </Dropdown.Back>
            <Dropdown.Close aria-label={t`Close`} />
          </Dropdown.Header>
          <ChartDashboardDateFilterCreateForm
            dropdownId={dropdownId}
            fieldMetadataId={fieldMetadataId}
            selectedFilterId={selectedFilterId}
            recordFilterId={recordFilterId}
          />
        </Dropdown.Page>
      </DropdownContent>
    </DropdownRoot>
  );
};
