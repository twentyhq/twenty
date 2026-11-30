import { useConditionalAvailabilityFilterBuilderContextOrThrow } from '@/conditional-availability/filter-builder/contexts/ConditionalAvailabilityFilterBuilderContext';
import { useUpdateConditionalAvailabilityFilterSettings } from '@/conditional-availability/filter-builder/hooks/useUpdateConditionalAvailabilityFilterSettings';
import { type ConditionalAvailabilityFilter } from '@/conditional-availability/filter-builder/types/ConditionalAvailabilityFilter';
import { updateConditionalAvailabilityFilter } from '@/conditional-availability/filter-builder/utils/updateConditionalAvailabilityFilter';
import { FormFieldInput } from '@/object-record/record-field/ui/components/FormFieldInput';
import { FormNumberFieldInput } from '@/object-record/record-field/ui/form-types/components/FormNumberFieldInput';
import { isBoolean, isNonEmptyString, isNumber } from '@sniptt/guards';
import { FieldMetadataType } from 'twenty-shared/types';
import {
  convertCurrencyAmountToCurrencyMicros,
  convertCurrencyMicrosToCurrencyAmount,
} from 'twenty-shared/utils';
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

  if (fieldType === FieldMetadataType.CURRENCY) {
    return (
      <FormNumberFieldInput
        defaultValue={
          isNumber(value)
            ? convertCurrencyMicrosToCurrencyAmount(value)
            : undefined
        }
        onChange={(amount) =>
          handleValueChange(
            isNumber(amount)
              ? convertCurrencyAmountToCurrencyMicros(amount)
              : null,
          )
        }
        readonly={readonly}
      />
    );
  }

  return (
    <FormFieldInput
      field={{ type: fieldType, label: '', metadata: { fieldName: '' } }}
      defaultValue={value ?? null}
      onChange={handleValueChange}
      readonly={readonly}
    />
  );
};
