import { useConditionalAvailabilityFilterBuilderContextOrThrow } from '@/conditional-availability/filter-builder/contexts/ConditionalAvailabilityFilterBuilderContext';
import { useUpdateConditionalAvailabilityFilterSettings } from '@/conditional-availability/filter-builder/hooks/useUpdateConditionalAvailabilityFilterSettings';
import { type ConditionalAvailabilityFilter } from '@/conditional-availability/filter-builder/types/ConditionalAvailabilityFilter';
import { updateConditionalAvailabilityFilter } from '@/conditional-availability/filter-builder/utils/updateConditionalAvailabilityFilter';
import { FormFieldInput } from '@/object-record/record-field/ui/components/FormFieldInput';
import { FormBooleanFieldInput } from '@/object-record/record-field/ui/form-types/components/FormBooleanFieldInput';
import { FormCurrencyAmountFieldInput } from '@/object-record/record-field/ui/form-types/components/FormCurrencyAmountFieldInput';
import { isBoolean, isNonEmptyString, isNumber } from '@sniptt/guards';
import { FieldMetadataType } from 'twenty-shared/types';
import { type JsonValue } from 'type-fest';

type ConditionalAvailabilityFilterFormFieldInputProps = {
  filter: ConditionalAvailabilityFilter;
  fieldType: FieldMetadataType;
};

export const ConditionalAvailabilityFilterFormFieldInput = ({
  filter,
  fieldType,
}: ConditionalAvailabilityFilterFormFieldInputProps) => {
  const { readonly } = useConditionalAvailabilityFilterBuilderContextOrThrow();
  const { updateConditionalAvailabilityFilterSettings } =
    useUpdateConditionalAvailabilityFilterSettings();

  const [value] = filter.values;

  const handleValueChange = (nextValue: JsonValue) => {
    const values =
      isNumber(nextValue) || isBoolean(nextValue) || isNonEmptyString(nextValue)
        ? [nextValue]
        : [];

    updateConditionalAvailabilityFilterSettings(
      (currentConditionalAvailabilityFilterGroup) =>
        updateConditionalAvailabilityFilter({
          filterGroup: currentConditionalAvailabilityFilterGroup,
          filterId: filter.id,
          update: (filterToUpdate) => ({ ...filterToUpdate, values }),
        }),
    );
  };

  switch (fieldType) {
    case FieldMetadataType.CURRENCY:
      return (
        <FormCurrencyAmountFieldInput
          defaultValue={isNumber(value) ? value : undefined}
          onChange={handleValueChange}
          readonly={readonly}
        />
      );
    case FieldMetadataType.BOOLEAN:
      return (
        <FormBooleanFieldInput
          defaultValue={isBoolean(value) ? value : undefined}
          onChange={handleValueChange}
          readonly={readonly}
        />
      );
    default:
      return (
        <FormFieldInput
          field={{ type: fieldType, label: '', metadata: { fieldName: '' } }}
          defaultValue={value ?? null}
          onChange={handleValueChange}
          readonly={readonly}
        />
      );
  }
};
