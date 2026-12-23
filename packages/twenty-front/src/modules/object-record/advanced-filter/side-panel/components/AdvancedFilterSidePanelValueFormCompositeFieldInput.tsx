import {
  FieldActorSource,
  StandardObjectNameSingular,
} from 'twenty-shared/types';
import { useFieldMetadataItemById } from '@/object-metadata/hooks/useFieldMetadataItemById';
import { getFieldMetadataItemCategories } from '@/object-metadata/utils/getFieldMetadataItemCategories';
import { isFilterOnCategorySubField } from '@/object-record/object-filter-dropdown/utils/isFilterOnCategorySubField';
import { AdvancedFilterContext } from '@/object-record/advanced-filter/states/context/AdvancedFilterContext';
import { subFieldNameUsedInDropdownComponentState } from '@/object-record/object-filter-dropdown/states/subFieldNameUsedInDropdownComponentState';
import { FormCountryMultiSelectInput } from '@/object-record/record-field/ui/form-types/components/FormCountryMultiSelectInput';
import { FormMultiSelectFieldInput } from '@/object-record/record-field/ui/form-types/components/FormMultiSelectFieldInput';
import { FormNumberFieldInput } from '@/object-record/record-field/ui/form-types/components/FormNumberFieldInput';
import { FormTextFieldInput } from '@/object-record/record-field/ui/form-types/components/FormTextFieldInput';
import { FormRelationFilterValueInput } from '@/object-record/record-field/ui/form-types/components/FormRelationFilterValueInput';

import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { useCurrencies } from '@/ui/input/components/internal/hooks/useCurrencies';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useContext } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { useIcons } from 'twenty-ui/icon/provider';
import { type SelectOption } from 'twenty-ui/primitives/input';
import { type JsonValue } from 'type-fest';

const ACTOR_SOURCE_OPTIONS: SelectOption[] = Object.values(
  FieldActorSource,
).map((source) => ({
  label: source.charAt(0) + source.slice(1).toLowerCase(),
  value: source,
}));

export const AdvancedFilterSidePanelValueFormCompositeFieldInput = ({
  recordFilter,
  onChange,
  onClear,
}: {
  recordFilter: RecordFilter;
  onChange: (newValue: JsonValue) => void;
  onClear: () => void;
}) => {
  const { VariablePicker } = useContext(AdvancedFilterContext);

  const subFieldNameUsedInDropdown = useAtomComponentStateValue(
    subFieldNameUsedInDropdownComponentState,
  );

  const filterType = recordFilter.type;

  const { readonly } = useContext(AdvancedFilterContext);

  const currencies = useCurrencies();

  const { getIcon } = useIcons();

  const { fieldMetadataItem } = useFieldMetadataItemById(
    recordFilter.fieldMetadataId,
  );

  const categoryOptions: SelectOption[] = isDefined(fieldMetadataItem)
    ? getFieldMetadataItemCategories(fieldMetadataItem).map((category) => ({
        label: category.label,
        value: category.value,
        Icon: getIcon(category.icon),
      }))
    : [];

  if (
    (filterType === 'PHONES' || filterType === 'EMAILS') &&
    isFilterOnCategorySubField(recordFilter.subFieldName)
  ) {
    return (
      <FormMultiSelectFieldInput
        defaultValue={recordFilter.value}
        onChange={onChange}
        VariablePicker={VariablePicker}
        options={categoryOptions}
        readonly={readonly}
      />
    );
  }

  return (
    <>
      {filterType === 'ADDRESS' ? (
        subFieldNameUsedInDropdown === 'addressCountry' ? (
          <FormCountryMultiSelectInput
            defaultValue={recordFilter.value}
            onChange={onChange}
            VariablePicker={VariablePicker}
            readonly={readonly}
          />
        ) : (
          <FormTextFieldInput
            defaultValue={recordFilter.value}
            onChange={onChange}
            VariablePicker={VariablePicker}
            readonly={readonly}
          />
        )
      ) : filterType === 'CURRENCY' ? (
        recordFilter.subFieldName === 'currencyCode' ? (
          <FormMultiSelectFieldInput
            defaultValue={recordFilter.value}
            onChange={onChange}
            VariablePicker={VariablePicker}
            options={currencies}
            readonly={readonly}
          />
        ) : recordFilter.subFieldName === 'amountMicros' ? (
          <FormNumberFieldInput
            defaultValue={recordFilter.value}
            onChange={onChange}
            VariablePicker={VariablePicker}
            readonly={readonly}
          />
        ) : null
      ) : filterType === 'PHONES' ? (
        recordFilter.subFieldName === 'primaryPhoneNumber' ? (
          <FormNumberFieldInput
            defaultValue={recordFilter.value}
            onChange={onChange}
            VariablePicker={VariablePicker}
            readonly={readonly}
          />
        ) : (
          <FormTextFieldInput
            defaultValue={recordFilter.value}
            onChange={onChange}
            VariablePicker={VariablePicker}
            readonly={readonly}
          />
        )
      ) : filterType === 'ACTOR' ? (
        recordFilter.subFieldName === 'source' ? (
          <FormMultiSelectFieldInput
            defaultValue={recordFilter.value}
            onChange={onChange}
            options={ACTOR_SOURCE_OPTIONS}
            readonly={readonly}
            VariablePicker={VariablePicker}
          />
        ) : recordFilter.subFieldName === 'workspaceMemberId' ? (
          <FormRelationFilterValueInput
            objectNameSingular={StandardObjectNameSingular.WorkspaceMember}
            defaultValue={recordFilter.value}
            onChange={onChange}
            onClear={onClear}
            VariablePicker={VariablePicker}
            readonly={readonly}
          />
        ) : (
          <FormTextFieldInput
            defaultValue={recordFilter.value}
            onChange={onChange}
            VariablePicker={VariablePicker}
            readonly={readonly}
          />
        )
      ) : (
        <FormTextFieldInput
          defaultValue={recordFilter.value}
          onChange={onChange}
          VariablePicker={VariablePicker}
          readonly={readonly}
        />
      )}
    </>
  );
};
