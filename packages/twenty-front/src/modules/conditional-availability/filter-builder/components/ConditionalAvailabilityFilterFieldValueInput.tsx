import { ConditionalAvailabilityFilterValueInput } from '@/conditional-availability/filter-builder/components/ConditionalAvailabilityFilterValueInput';
import { useConditionalAvailabilityFilterBuilderContextOrThrow } from '@/conditional-availability/filter-builder/contexts/ConditionalAvailabilityFilterBuilderContext';
import { useUpdateConditionalAvailabilityFilterSettings } from '@/conditional-availability/filter-builder/hooks/useUpdateConditionalAvailabilityFilterSettings';
import { type ConditionalAvailabilityFilter } from '@/conditional-availability/filter-builder/types/ConditionalAvailabilityFilter';
import { type ConditionalAvailabilityFilterField } from '@/conditional-availability/filter-builder/types/ConditionalAvailabilityFilterField';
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

type ConditionalAvailabilityFilterFieldValueInputProps = {
  filterFields: ConditionalAvailabilityFilterField[];
  filter: ConditionalAvailabilityFilter;
  type: FieldMetadataType;
};

export const ConditionalAvailabilityFilterFieldValueInput = ({
  filterFields,
  filter,
  type,
}: ConditionalAvailabilityFilterFieldValueInputProps) => {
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

  switch (type) {
    case FieldMetadataType.SELECT:
    case FieldMetadataType.RELATION:
      return (
        <ConditionalAvailabilityFilterValueInput
          filterFields={filterFields}
          filter={filter}
        />
      );
    case FieldMetadataType.CURRENCY:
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
    default:
      return (
        <FormFieldInput
          field={{ type, label: '', metadata: { fieldName: '' } }}
          defaultValue={value ?? null}
          onChange={handleValueChange}
          readonly={readonly}
        />
      );
  }
};
