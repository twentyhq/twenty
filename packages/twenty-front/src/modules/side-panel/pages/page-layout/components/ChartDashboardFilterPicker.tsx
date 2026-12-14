import { AdvancedFilterContext } from '@/object-record/advanced-filter/states/context/AdvancedFilterContext';
import { DASHBOARD_FILTER_TYPE_ICONS } from '@/page-layout/dashboard-filters/constants/DashboardFilterTypeIcons';
import { dashboardDraftFiltersComponentSelector } from '@/page-layout/dashboard-filters/states/selectors/dashboardDraftFiltersComponentSelector';
import { getDashboardFilterTypeForFieldType } from '@/page-layout/dashboard-filters/utils/getDashboardFilterTypeForFieldType';
import { pageLayoutEditingWidgetIdComponentState } from '@/page-layout/states/pageLayoutEditingWidgetIdComponentState';
import { ChartDashboardFilterCreateForm } from '@/side-panel/pages/page-layout/components/ChartDashboardFilterCreateForm';
import { ChartDashboardFilterPickerTrigger } from '@/side-panel/pages/page-layout/components/ChartDashboardFilterPickerTrigger';
import { useConnectChartDashboardFilter } from '@/side-panel/pages/page-layout/hooks/useConnectChartDashboardFilter';
import { usePageLayoutSidePanelTarget } from '@/side-panel/pages/page-layout/hooks/usePageLayoutSidePanelTarget';
import { chartDashboardFilterNewNameComponentFamilyState } from '@/side-panel/pages/page-layout/states/chartDashboardFilterNewNameComponentFamilyState';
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
import { IconFilter } from 'twenty-ui/icon';

const CHART_DASHBOARD_FILTER_PICKER_SIDE_OFFSET = 4;

type ChartDashboardFilterPickerProps = {
  dropdownId: string;
  fieldMetadataId: string;
  selectedFilterId?: string;
  isAttachedToInput?: boolean;
  recordFilterId?: string;
};

export const ChartDashboardFilterPicker = ({
  dropdownId,
  fieldMetadataId,
  selectedFilterId,
  isAttachedToInput = true,
  recordFilterId,
}: ChartDashboardFilterPickerProps) => {
  const { t } = useLingui();
  const { pageLayoutId } = usePageLayoutSidePanelTarget();
  const { objectMetadataItem } = useContext(AdvancedFilterContext);
  const filters = useAtomComponentSelectorValue(
    dashboardDraftFiltersComponentSelector,
    pageLayoutId,
  );
  const pageLayoutEditingWidgetId = useAtomComponentStateValue(
    pageLayoutEditingWidgetIdComponentState,
    pageLayoutId,
  );
  const setChartDashboardFilterNewName = useSetAtomComponentFamilyState(
    chartDashboardFilterNewNameComponentFamilyState,
    dropdownId,
    pageLayoutId,
  );
  const { connectChartDashboardFilter } = useConnectChartDashboardFilter();
  const [search, setSearch] = useState('');

  const fieldMetadataItem = objectMetadataItem.fields.find(
    ({ id }) => id === fieldMetadataId,
  );

  const filterType = isDefined(fieldMetadataItem)
    ? getDashboardFilterTypeForFieldType(fieldMetadataItem.type)
    : undefined;

  if (!isDefined(fieldMetadataItem) || !isDefined(filterType)) {
    return null;
  }

  const fieldLabel = fieldMetadataItem.label;
  const FilterTypeIcon = DASHBOARD_FILTER_TYPE_ICONS[filterType];
  const visibleFilters = filters.filter(
    ({ id, type, label, bindings }) =>
      type === filterType &&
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
    setChartDashboardFilterNewName(fieldLabel);
  };

  return (
    <DropdownRoot
      dropdownId={dropdownId}
      type="picker"
      onOpenChange={handleOpenChange}
    >
      <ChartDashboardFilterPickerTrigger
        isAttachedToInput={isAttachedToInput}
      />
      <DropdownContent
        align="end"
        sideOffset={CHART_DASHBOARD_FILTER_PICKER_SIDE_OFFSET}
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
            {visibleFilters.map(({ id, label }) => (
              <Dropdown.OptionItem
                key={id}
                selected={id === selectedFilterId}
                onSelect={() =>
                  connectChartDashboardFilter({
                    dropdownId,
                    filterId: id,
                    label,
                    type: filterType,
                    fieldMetadataId,
                    selectedFilterId,
                    recordFilterId,
                  })
                }
                startIcon={<FilterTypeIcon />}
              >
                {label}
              </Dropdown.OptionItem>
            ))}
            <Dropdown.ActionItem
              page="create"
              startIcon={<IconFilter />}
              onClick={() => setChartDashboardFilterNewName(fieldLabel)}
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
          <ChartDashboardFilterCreateForm
            dropdownId={dropdownId}
            fieldMetadataId={fieldMetadataId}
            filterType={filterType}
            selectedFilterId={selectedFilterId}
            recordFilterId={recordFilterId}
          />
        </Dropdown.Page>
      </DropdownContent>
    </DropdownRoot>
  );
};
