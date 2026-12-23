import { flattenedFieldMetadataItemsSelector } from '@/object-metadata/states/flattenedFieldMetadataItemsSelector';
import { getRecordFilterTypeAndLabelFromFieldMetadata } from '@/object-record/record-filter/utils/getRecordFilterTypeAndLabelFromFieldMetadata';
import { dashboardDraftFiltersComponentSelector } from '@/page-layout/dashboard-filters/states/selectors/dashboardDraftFiltersComponentSelector';
import { useDashboardFilterKindForBindingField } from '@/page-layout/dashboard-filters/hooks/useDashboardFilterKindForBindingField';
import { type DashboardFilterBindingField } from '@/page-layout/dashboard-filters/types/DashboardFilterBindingField';
import { getDashboardFilterIcon } from '@/page-layout/dashboard-filters/utils/getDashboardFilterIcon';
import { isDashboardFilterOfKind } from '@/page-layout/dashboard-filters/utils/isDashboardFilterOfKind';
import { pageLayoutEditingWidgetIdComponentState } from '@/page-layout/states/pageLayoutEditingWidgetIdComponentState';
import { DashboardFilterCreateForm } from '@/side-panel/pages/page-layout/components/DashboardFilterCreateForm';
import { DashboardFilterPickerTrigger } from '@/side-panel/pages/page-layout/components/DashboardFilterPickerTrigger';
import { useConnectDashboardFilter } from '@/side-panel/pages/page-layout/hooks/useConnectDashboardFilter';
import { usePageLayoutSidePanelTarget } from '@/side-panel/pages/page-layout/hooks/usePageLayoutSidePanelTarget';
import { dashboardFilterNewNameComponentFamilyState } from '@/side-panel/pages/page-layout/states/dashboardFilterNewNameComponentFamilyState';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useSetAtomComponentFamilyState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentFamilyState';
import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconPlus } from 'twenty-ui/icon';
import { useIcons } from 'twenty-ui/icon/provider';

const DASHBOARD_FILTER_PICKER_SIDE_OFFSET = 4;

type DashboardFilterPickerProps = {
  dropdownId: string;
  bindingField: DashboardFilterBindingField;
  selectedFilterId?: string;
  isAttachedToInput?: boolean;
  recordFilterId?: string;
};

export const DashboardFilterPicker = ({
  dropdownId,
  bindingField,
  selectedFilterId,
  isAttachedToInput = true,
  recordFilterId,
}: DashboardFilterPickerProps) => {
  const { t } = useLingui();
  const { pageLayoutId } = usePageLayoutSidePanelTarget();
  const flattenedFieldMetadataItems = useAtomStateValue(
    flattenedFieldMetadataItemsSelector,
  );
  const filters = useAtomComponentSelectorValue(
    dashboardDraftFiltersComponentSelector,
    pageLayoutId,
  );
  const pageLayoutEditingWidgetId = useAtomComponentStateValue(
    pageLayoutEditingWidgetIdComponentState,
    pageLayoutId,
  );
  const setDashboardFilterNewName = useSetAtomComponentFamilyState(
    dashboardFilterNewNameComponentFamilyState,
    dropdownId,
    pageLayoutId,
  );
  const { connectDashboardFilter } = useConnectDashboardFilter();
  const [search, setSearch] = useState('');
  const { getIcon } = useIcons();

  const filterKind = useDashboardFilterKindForBindingField(bindingField);
  const fieldTypeAndLabel = getRecordFilterTypeAndLabelFromFieldMetadata({
    fieldMetadataId: bindingField.fieldMetadataId,
    relationTargetFieldMetadataId: bindingField.relationTargetFieldMetadataId,
    fieldMetadataItems: flattenedFieldMetadataItems,
  });

  if (!isDefined(fieldTypeAndLabel) || !isDefined(filterKind)) {
    return null;
  }

  const fieldLabel = fieldTypeAndLabel.label;
  const visibleFilters = filters
    .filter(
      (filter) =>
        isDashboardFilterOfKind({ filter, kind: filterKind }) &&
        filter.label
          .toLocaleLowerCase()
          .includes(search.trim().toLocaleLowerCase()),
    )
    .map((filter) => ({
      ...filter,
      FilterIcon: getDashboardFilterIcon({ filter, getIcon }),
      isUsedOnThisWidget:
        filter.id !== selectedFilterId &&
        filter.bindings.some(
          ({ pageLayoutWidgetId }) =>
            pageLayoutWidgetId === pageLayoutEditingWidgetId,
        ),
    }));

  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      return;
    }

    setSearch('');
    setDashboardFilterNewName(fieldLabel);
  };

  return (
    <DropdownRoot
      dropdownId={dropdownId}
      type="picker"
      onOpenChange={handleOpenChange}
    >
      <DashboardFilterPickerTrigger isAttachedToInput={isAttachedToInput} />
      <DropdownContent
        align="end"
        sideOffset={DASHBOARD_FILTER_PICKER_SIDE_OFFSET}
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
          {isNonEmptyArray(visibleFilters) && (
            <>
              <Dropdown.Section scrollable>
                {visibleFilters.map(
                  ({ id, label, isUsedOnThisWidget, FilterIcon }) => (
                    <Dropdown.OptionItem
                      key={id}
                      selected={id === selectedFilterId}
                      disabled={isUsedOnThisWidget}
                      description={
                        isUsedOnThisWidget ? t`Used on this widget` : undefined
                      }
                      descriptionPlacement="end"
                      onSelect={() =>
                        connectDashboardFilter({
                          dropdownId,
                          filterId: id,
                          label,
                          filterKind,
                          bindingField,
                          selectedFilterId,
                          recordFilterId,
                        })
                      }
                      startIcon={<FilterIcon />}
                    >
                      {label}
                    </Dropdown.OptionItem>
                  ),
                )}
              </Dropdown.Section>
              <Dropdown.Separator />
            </>
          )}
          <Dropdown.Section>
            <Dropdown.ActionItem
              page="create"
              hasSubmenu={false}
              startIcon={<IconPlus />}
              onClick={() => setDashboardFilterNewName(fieldLabel)}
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
          <DashboardFilterCreateForm
            dropdownId={dropdownId}
            bindingField={bindingField}
            filterKind={filterKind}
            selectedFilterId={selectedFilterId}
            recordFilterId={recordFilterId}
          />
        </Dropdown.Page>
      </DropdownContent>
    </DropdownRoot>
  );
};
