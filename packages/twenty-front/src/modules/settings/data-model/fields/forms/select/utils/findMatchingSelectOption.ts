import { type FieldMetadataItemOption } from '@/object-metadata/types/FieldMetadataItem';

export const findMatchingSelectOption = ({
  options,
  label,
  value,
}: {
  options: FieldMetadataItemOption[];
  label: string;
  value: string;
}): FieldMetadataItemOption | undefined =>
  options.find(
    (option) => option.label.toLowerCase() === label.toLowerCase(),
  ) ?? options.find((option) => option.value === value);
