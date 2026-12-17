import { type FieldMetadataItemOption } from '@/object-metadata/types/FieldMetadataItem';
import { computeOptionValueFromLabel } from '@/object-metadata/utils/computeOptionValueFromLabel';

export const renameSelectOption = ({
  option,
  label,
  isApiValueReadOnly,
}: {
  option: FieldMetadataItemOption;
  label: string;
  isApiValueReadOnly: boolean;
}): FieldMetadataItemOption => {
  const shouldKeepApiValue =
    isApiValueReadOnly ||
    option.value !== computeOptionValueFromLabel(option.label);

  return {
    ...option,
    label,
    value: shouldKeepApiValue
      ? option.value
      : computeOptionValueFromLabel(label),
  };
};
