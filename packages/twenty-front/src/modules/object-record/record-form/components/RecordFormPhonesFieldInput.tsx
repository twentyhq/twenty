import { usePhonesItemConfig } from '@/object-record/record-field/ui/meta-types/input/hooks/usePhonesItemConfig';
import { createFieldValueFromPhones } from '@/object-record/record-field/ui/meta-types/input/utils/createFieldValueFromPhones';
import { createPhonesFromFieldValue } from '@/object-record/record-field/ui/meta-types/input/utils/phonesUtils';
import { type FieldPhonesValue } from '@/object-record/record-field/ui/types/FieldMetadata';
import { RecordFormMultiItemFieldInput } from '@/object-record/record-form/components/RecordFormMultiItemFieldInput';
import { useLingui } from '@lingui/react/macro';
import { type CountryCode } from 'libphonenumber-js';
import { type FieldMetadataCategoryOption } from 'twenty-shared/types';

type RecordFormPhonesFieldInputProps = {
  label?: string;
  defaultValue?: FieldPhonesValue;
  maxNumberOfValues?: number | null;
  placeholder?: string;
  defaultCountry?: CountryCode;
  categories?: FieldMetadataCategoryOption[];
  onChange: (value: FieldPhonesValue) => void;
};

export const RecordFormPhonesFieldInput = ({
  label,
  defaultValue,
  maxNumberOfValues,
  placeholder,
  defaultCountry,
  categories,
  onChange,
}: RecordFormPhonesFieldInputProps) => {
  const { t } = useLingui();
  const config = usePhonesItemConfig({
    categories,
    defaultCountry,
    placeholder,
  });

  return (
    <RecordFormMultiItemFieldInput
      label={label}
      defaultItems={createPhonesFromFieldValue(defaultValue)}
      maxNumberOfValues={maxNumberOfValues}
      errorMessage={t`Enter a valid phone number`}
      config={config}
      onItemsChange={(items) => onChange(createFieldValueFromPhones(items))}
    />
  );
};
