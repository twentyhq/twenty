import { useApplyObjectFilterDropdownFilterValue } from '@/object-record/object-filter-dropdown/hooks/useApplyObjectFilterDropdownFilterValue';
import { useObjectFilterDropdownFilterValue } from '@/object-record/object-filter-dropdown/hooks/useObjectFilterDropdownFilterValue';
import { fieldMetadataItemUsedInDropdownComponentSelector } from '@/object-record/object-filter-dropdown/states/fieldMetadataItemUsedInDropdownComponentSelector';
import { BooleanDisplay } from '@/ui/field/display/components/BooleanDisplay';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { Dropdown } from 'twenty-ui/components/navigation';

export const ObjectFilterDropdownBooleanSelect = () => {
  const { t } = useLingui();

  const fieldMetadataItemUsedInDropdown = useAtomComponentSelectorValue(
    fieldMetadataItemUsedInDropdownComponentSelector,
  );

  const { objectFilterDropdownFilterValue } =
    useObjectFilterDropdownFilterValue();

  const { applyObjectFilterDropdownFilterValue } =
    useApplyObjectFilterDropdownFilterValue();

  const handleValueChange = (newValue: string | null) => {
    if (!isDefined(newValue)) {
      return;
    }

    applyObjectFilterDropdownFilterValue(
      newValue,
      newValue === 'true' ? t`True` : t`False`,
    );
  };

  return (
    <Dropdown.Section>
      <Dropdown.SelectionGroup
        aria-label={fieldMetadataItemUsedInDropdown?.label}
        value={objectFilterDropdownFilterValue ?? ''}
        onValueChange={handleValueChange}
      >
        {[true, false].map((option) => (
          <Dropdown.OptionItem key={String(option)} value={String(option)}>
            <BooleanDisplay value={option} />
          </Dropdown.OptionItem>
        ))}
      </Dropdown.SelectionGroup>
    </Dropdown.Section>
  );
};
