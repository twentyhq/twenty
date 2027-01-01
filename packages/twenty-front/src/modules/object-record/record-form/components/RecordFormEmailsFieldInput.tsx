import { useEmailsItemConfig } from '@/object-record/record-field/ui/meta-types/input/hooks/useEmailsItemConfig';
import { createFieldValueFromEmails } from '@/object-record/record-field/ui/meta-types/input/utils/createFieldValueFromEmails';
import { createEmailsFromFieldValue } from '@/object-record/record-field/ui/meta-types/input/utils/createEmailsFromFieldValue';
import { type FieldEmailsValue } from '@/object-record/record-field/ui/types/FieldMetadata';
import { RecordFormMultiItemFieldInput } from '@/object-record/record-form/components/RecordFormMultiItemFieldInput';
import { useLingui } from '@lingui/react/macro';
import { type FieldMetadataCategoryOption } from 'twenty-shared/types';

type RecordFormEmailsFieldInputProps = {
  label?: string;
  defaultValue?: FieldEmailsValue;
  maxNumberOfValues?: number | null;
  placeholder?: string;
  categories?: FieldMetadataCategoryOption[];
  onChange: (value: FieldEmailsValue) => void;
};

export const RecordFormEmailsFieldInput = ({
  label,
  defaultValue,
  maxNumberOfValues,
  placeholder,
  categories,
  onChange,
}: RecordFormEmailsFieldInputProps) => {
  const { t } = useLingui();
  const config = useEmailsItemConfig({ categories, placeholder });

  return (
    <RecordFormMultiItemFieldInput
      label={label}
      defaultItems={createEmailsFromFieldValue(defaultValue)}
      maxNumberOfValues={maxNumberOfValues}
      errorMessage={t`Enter a valid email`}
      config={config}
      onItemsChange={(items) => onChange(createFieldValueFromEmails(items))}
    />
  );
};
