import { useConditionalAvailabilityFilterBuilderContextOrThrow } from '@/conditional-availability/filter-builder/contexts/ConditionalAvailabilityFilterBuilderContext';
import { useUpdateConditionalAvailabilityFilterSettings } from '@/conditional-availability/filter-builder/hooks/useUpdateConditionalAvailabilityFilterSettings';
import { type ConditionalAvailabilityFilter } from '@/conditional-availability/filter-builder/types/ConditionalAvailabilityFilter';
import { type ConditionalAvailabilityFilterField } from '@/conditional-availability/filter-builder/types/ConditionalAvailabilityFilterField';
import { createEmptyConditionalAvailabilityFilter } from '@/conditional-availability/filter-builder/utils/createEmptyConditionalAvailabilityFilter';
import { findConditionalAvailabilityFilterField } from '@/conditional-availability/filter-builder/utils/findConditionalAvailabilityFilterField';
import { updateConditionalAvailabilityFilter } from '@/conditional-availability/filter-builder/utils/updateConditionalAvailabilityFilter';
import { DEFAULT_ADVANCED_FILTER_DROPDOWN_SIDE_OFFSET } from '@/object-record/advanced-filter/constants/DefaultAdvancedFilterDropdownSideOffset';
import { SelectControl } from '@/ui/input/components/SelectControl';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { useLingui } from '@lingui/react/macro';
import { Fragment, useState } from 'react';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { Dropdown } from 'twenty-ui/components/navigation';
import { useTheme } from 'twenty-ui/theme';

type ConditionalAvailabilityFilterFieldSelectProps = {
  filterFields: ConditionalAvailabilityFilterField[];
  filter: ConditionalAvailabilityFilter;
};

export const ConditionalAvailabilityFilterFieldSelect = ({
  filterFields,
  filter,
}: ConditionalAvailabilityFilterFieldSelectProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const { readonly } = useConditionalAvailabilityFilterBuilderContextOrThrow();
  const { updateConditionalAvailabilityFilterSettings } =
    useUpdateConditionalAvailabilityFilterSettings();
  const [searchInput, setSearchInput] = useState('');

  const selectedField = findConditionalAvailabilityFilterField({
    filterFields,
    filter,
  });

  const control = (
    <SelectControl
      selectedOption={{
        value: filter.variable,
        label: selectedField?.label ?? t`Unknown field`,
        Icon: selectedField?.Icon,
      }}
      isDisabled={readonly}
    />
  );

  if (readonly) {
    return control;
  }

  const matchingFields = filterFields.filter((field) =>
    field.label
      .toLocaleLowerCase()
      .includes(searchInput.trim().toLocaleLowerCase()),
  );
  const currentRecordFields = matchingFields.filter(
    (field) => field.key === 'currentRecord',
  );
  const [firstCurrentRecordField] = currentRecordFields;

  const sections = [
    {
      label: t`Current user`,
      fields: matchingFields.filter(
        (field) =>
          field.key === 'currentRole' || field.key === 'currentWorkspaceMember',
      ),
    },
    {
      label: t`Device`,
      fields: matchingFields.filter((field) => field.key === 'device'),
    },
    {
      label: firstCurrentRecordField?.objectLabelSingular ?? '',
      fields: currentRecordFields,
    },
  ].filter(({ fields }) => isNonEmptyArray(fields));

  const handleFieldChange = (fieldIndex: string | null) => {
    const field = isDefined(fieldIndex)
      ? filterFields[Number(fieldIndex)]
      : undefined;

    if (!isDefined(field)) {
      return;
    }

    updateConditionalAvailabilityFilterSettings(
      (currentConditionalAvailabilityFilterGroup) =>
        updateConditionalAvailabilityFilter({
          filterGroup: currentConditionalAvailabilityFilterGroup,
          filterId: filter.id,
          update: (filterToUpdate) => ({
            ...createEmptyConditionalAvailabilityFilter({
              variable: field.key,
              field: field.field,
            }),
            id: filterToUpdate.id,
          }),
        }),
    );
  };

  return (
    <DropdownRoot
      dropdownId={`conditional-availability-filter-field-${filter.id}`}
      type="picker"
      onOpenChange={(isOpen) => {
        if (isOpen) {
          setSearchInput('');
        }
      }}
    >
      <Dropdown.Trigger nativeButton={false} render={<div />}>
        {control}
      </Dropdown.Trigger>
      <DropdownContent
        width={GenericDropdownContentWidth.Large}
        align="start"
        sideOffset={DEFAULT_ADVANCED_FILTER_DROPDOWN_SIDE_OFFSET}
      >
        <Dropdown.Search
          value={searchInput}
          onValueChange={setSearchInput}
          placeholder={t`Search fields`}
          aria-label={t`Search fields`}
        />
        <Dropdown.Separator />
        <Dropdown.SelectionGroup
          aria-label={t`Field`}
          value={
            isDefined(selectedField)
              ? String(filterFields.indexOf(selectedField))
              : null
          }
          onValueChange={handleFieldChange}
        >
          <Dropdown.Section scrollable>
            {sections.map((section, sectionIndex) => (
              <Fragment key={section.label}>
                {sectionIndex > 0 && <Dropdown.Separator />}
                <Dropdown.Section label={section.label}>
                  {section.fields.map((field) => {
                    const fieldIndex = String(filterFields.indexOf(field));

                    return (
                      <Dropdown.OptionItem
                        key={fieldIndex}
                        value={fieldIndex}
                        startIcon={<field.Icon size={theme.icon.size.md} />}
                      >
                        {field.label}
                      </Dropdown.OptionItem>
                    );
                  })}
                </Dropdown.Section>
              </Fragment>
            ))}
          </Dropdown.Section>
        </Dropdown.SelectionGroup>
      </DropdownContent>
    </DropdownRoot>
  );
};
