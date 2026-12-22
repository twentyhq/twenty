import { useLingui } from '@lingui/react/macro';
import { isNonEmptyArray } from '@sniptt/guards';
import { Dropdown } from 'twenty-ui/components/navigation';
import { useIcons } from 'twenty-ui/icon/provider';

import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { useFilterDropdownSelectableFieldMetadataItems } from '@/object-record/object-filter-dropdown/hooks/useFilterDropdownSelectableFieldMetadataItems';
import { objectFilterDropdownSearchInputComponentState } from '@/object-record/object-filter-dropdown/states/objectFilterDropdownSearchInputComponentState';
import { useAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentState';

type EditableFilterChipFieldMenuProps = {
  selectedFieldMetadataItemId?: string;
  onFieldSelect: (fieldMetadataItem: FieldMetadataItem) => void;
};

export const EditableFilterChipFieldMenu = ({
  selectedFieldMetadataItemId,
  onFieldSelect,
}: EditableFilterChipFieldMenuProps) => {
  const { t } = useLingui();
  const { getIcon } = useIcons();

  const [objectFilterDropdownSearchInput, setObjectFilterDropdownSearchInput] =
    useAtomComponentState(objectFilterDropdownSearchInputComponentState);

  const {
    selectableVisibleFieldMetadataItems,
    selectableHiddenFieldMetadataItems,
  } = useFilterDropdownSelectableFieldMetadataItems();

  const renderFieldOption = (fieldMetadataItem: FieldMetadataItem) => {
    const FieldIcon = getIcon(fieldMetadataItem.icon);

    return (
      <Dropdown.OptionItem
        key={fieldMetadataItem.id}
        value={fieldMetadataItem.id}
        startIcon={<FieldIcon />}
        onSelect={() => onFieldSelect(fieldMetadataItem)}
      >
        {fieldMetadataItem.label}
      </Dropdown.OptionItem>
    );
  };

  const renderFieldSection = ({
    label,
    fieldMetadataItems,
  }: {
    label: string;
    fieldMetadataItems: FieldMetadataItem[];
  }) => (
    <Dropdown.Section label={label}>
      <Dropdown.SelectionGroup
        aria-label={label}
        value={selectedFieldMetadataItemId ?? null}
        closeOnSelect={false}
      >
        {fieldMetadataItems.map(renderFieldOption)}
      </Dropdown.SelectionGroup>
    </Dropdown.Section>
  );

  const hasNoResults =
    !isNonEmptyArray(selectableVisibleFieldMetadataItems) &&
    !isNonEmptyArray(selectableHiddenFieldMetadataItems);

  return (
    <>
      <Dropdown.Search
        aria-label={t`Search fields`}
        placeholder={t`Search fields`}
        value={objectFilterDropdownSearchInput}
        onValueChange={setObjectFilterDropdownSearchInput}
      />
      {isNonEmptyArray(selectableVisibleFieldMetadataItems) &&
        renderFieldSection({
          label: t`Visible fields`,
          fieldMetadataItems: selectableVisibleFieldMetadataItems,
        })}
      {isNonEmptyArray(selectableHiddenFieldMetadataItems) &&
        renderFieldSection({
          label: t`Hidden fields`,
          fieldMetadataItems: selectableHiddenFieldMetadataItems,
        })}
      {hasNoResults && <Dropdown.Empty>{t`No fields found`}</Dropdown.Empty>}
    </>
  );
};
