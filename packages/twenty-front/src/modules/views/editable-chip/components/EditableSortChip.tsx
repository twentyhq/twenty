import { SelectOptionIcon } from '@/ui/input/components/SelectOptionIcon';
import { useFieldMetadataItemByIdOrThrow } from '@/object-metadata/hooks/useFieldMetadataItemByIdOrThrow';
import { fieldMetadataItemByIdSelector } from '@/object-metadata/states/fieldMetadataItemByIdSelector';
import { getRelationTargetFieldLabel } from '@/object-metadata/utils/getRelationTargetFieldLabel';
import { useSortSubFieldChoicesForField } from '@/object-metadata/hooks/useSortSubFieldChoicesForField';
import { useRemoveRecordSort } from '@/object-record/record-sort/hooks/useRemoveRecordSort';
import { useUpsertRecordSort } from '@/object-record/record-sort/hooks/useUpsertRecordSort';
import { type RecordSort } from '@/object-record/record-sort/types/RecordSort';
import { FilterChip } from 'twenty-ui/components/input';
import { Dropdown } from 'twenty-ui/components/navigation';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { IconArrowDown, IconArrowUp, IconX } from 'twenty-ui/icon';
import {
  OverflowingTextTooltipModeProvider,
  OverflowingTextWithTooltip,
} from 'twenty-ui/primitives/typography';
import { ViewSortDirection } from '~/generated-metadata/graphql';

type EditableSortChipProps = {
  recordSort: RecordSort;
};

export const EditableSortChip = ({ recordSort }: EditableSortChipProps) => {
  const { t } = useLingui();
  const { removeRecordSort } = useRemoveRecordSort();
  const { upsertRecordSort } = useUpsertRecordSort();

  const { fieldMetadataItem } = useFieldMetadataItemByIdOrThrow(
    recordSort.fieldMetadataId,
  );

  const { foundFieldMetadataItem: relationTargetFieldMetadataItem } =
    useAtomFamilySelectorValue(fieldMetadataItemByIdSelector, {
      fieldMetadataItemId: recordSort.relationTargetFieldMetadataId ?? '',
    });

  const label = isDefined(relationTargetFieldMetadataItem)
    ? getRelationTargetFieldLabel({
        sourceFieldMetadataItem: fieldMetadataItem,
        relationTargetFieldMetadataItem,
      })
    : fieldMetadataItem.label;

  const subFieldChoices = useSortSubFieldChoicesForField({
    fieldMetadataItem: relationTargetFieldMetadataItem ?? fieldMetadataItem,
    primaryCompositeSubField: recordSort.subFieldName,
  });

  const dropdownId = `sort-chip-${recordSort.id}`;

  const setDirection = (direction: ViewSortDirection) => {
    upsertRecordSort({ ...recordSort, direction });
  };

  const toggleDirection = () => {
    setDirection(
      recordSort.direction === ViewSortDirection.ASC
        ? ViewSortDirection.DESC
        : ViewSortDirection.ASC,
    );
  };

  const handleRemove = () => {
    removeRecordSort(recordSort.fieldMetadataId);
  };

  const handleSubFieldSelect = (value: string) => {
    upsertRecordSort({ ...recordSort, subFieldName: value });
  };

  const isDescending = recordSort.direction === ViewSortDirection.DESC;
  const directionLabel = isDescending ? t`Descending` : t`Ascending`;

  const removeButton = (
    <FilterChip.Action
      aria-label={t`Remove ${label} sort`}
      onClick={handleRemove}
    >
      <IconX />
    </FilterChip.Action>
  );

  const propertyLabel = isDefined(subFieldChoices)
    ? `${label} · ${subFieldChoices.selectedLabel}`
    : label;

  const property = (
    <FilterChip.Property
      aria-label={t`${propertyLabel}, ${directionLabel}`}
      startIcon={isDescending ? <IconArrowDown /> : <IconArrowUp />}
      onClick={isDefined(subFieldChoices) ? undefined : toggleDirection}
    >
      <OverflowingTextTooltipModeProvider mode="measure-on-open">
        <OverflowingTextWithTooltip text={propertyLabel} tooltipPlace="top" />
      </OverflowingTextTooltipModeProvider>
    </FilterChip.Property>
  );

  if (!isDefined(subFieldChoices)) {
    return (
      <FilterChip.Root aria-label={t`${label} sort`}>
        {property}
        {removeButton}
      </FilterChip.Root>
    );
  }

  return (
    <DropdownRoot dropdownId={dropdownId} type="picker">
      <FilterChip.Root aria-label={t`${label} sort`}>
        <Dropdown.Trigger render={property} />
        {removeButton}
      </FilterChip.Root>
      <DropdownContent sideOffset={8}>
        <Dropdown.Section>
          <Dropdown.OptionItem
            onSelect={() => setDirection(ViewSortDirection.ASC)}
            selected={recordSort.direction === ViewSortDirection.ASC}
            startIcon={<SelectOptionIcon Icon={IconArrowUp} />}
          >{t`Ascending`}</Dropdown.OptionItem>
          <Dropdown.OptionItem
            onSelect={() => setDirection(ViewSortDirection.DESC)}
            selected={recordSort.direction === ViewSortDirection.DESC}
            startIcon={<SelectOptionIcon Icon={IconArrowDown} />}
          >{t`Descending`}</Dropdown.OptionItem>
        </Dropdown.Section>
        <Dropdown.Separator />
        <Dropdown.Section>
          {subFieldChoices.options.map((option) => (
            <Dropdown.OptionItem
              key={option.value}
              onSelect={() => handleSubFieldSelect(option.value)}
              selected={option.value === subFieldChoices.selectedValue}
            >
              {option.label}
            </Dropdown.OptionItem>
          ))}
        </Dropdown.Section>
      </DropdownContent>
    </DropdownRoot>
  );
};
