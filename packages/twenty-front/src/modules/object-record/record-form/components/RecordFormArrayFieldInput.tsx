import { useArrayItemConfig } from '@/object-record/record-field/ui/meta-types/input/hooks/useArrayItemConfig';
import { type FieldArrayValue } from '@/object-record/record-field/ui/types/FieldMetadata';
import { RecordFormMultiItemFieldInput } from '@/object-record/record-form/components/RecordFormMultiItemFieldInput';

type RecordFormArrayFieldInputProps = {
  label?: string;
  defaultValue?: FieldArrayValue | null;
  maxNumberOfValues?: number | null;
  onChange: (value: FieldArrayValue) => void;
};

export const RecordFormArrayFieldInput = ({
  label,
  defaultValue,
  maxNumberOfValues,
  onChange,
}: RecordFormArrayFieldInputProps) => (
  <RecordFormMultiItemFieldInput
    label={label}
    defaultItems={defaultValue ?? []}
    maxNumberOfValues={maxNumberOfValues}
    config={useArrayItemConfig()}
    onItemsChange={onChange}
  />
);
