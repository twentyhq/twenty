import { useLinksItemConfig } from '@/object-record/record-field/ui/meta-types/input/hooks/useLinksItemConfig';
import { createFieldValueFromLinks } from '@/object-record/record-field/ui/meta-types/input/utils/createFieldValueFromLinks';
import { getFieldLinkDefinedLinks } from '@/object-record/record-field/ui/meta-types/input/utils/getFieldLinkDefinedLinks';
import { type FieldLinksValue } from '@/object-record/record-field/ui/types/FieldMetadata';
import { RecordFormMultiItemFieldInput } from '@/object-record/record-form/components/RecordFormMultiItemFieldInput';
import { useLingui } from '@lingui/react/macro';

type RecordFormLinksFieldInputProps = {
  label?: string;
  defaultValue?: FieldLinksValue;
  maxNumberOfValues?: number | null;
  placeholder?: string;
  isDomainField: boolean;
  onChange: (value: FieldLinksValue) => void;
};

export const RecordFormLinksFieldInput = ({
  label,
  defaultValue,
  maxNumberOfValues,
  placeholder,
  isDomainField,
  onChange,
}: RecordFormLinksFieldInputProps) => {
  const { t } = useLingui();
  const config = useLinksItemConfig({ isDomainField, placeholder });

  return (
    <RecordFormMultiItemFieldInput
      label={label}
      defaultItems={getFieldLinkDefinedLinks(defaultValue)}
      maxNumberOfValues={maxNumberOfValues}
      errorMessage={
        isDomainField ? t`Enter a valid domain` : t`Enter a valid URL`
      }
      config={config}
      onItemsChange={(items) => onChange(createFieldValueFromLinks(items))}
    />
  );
};
