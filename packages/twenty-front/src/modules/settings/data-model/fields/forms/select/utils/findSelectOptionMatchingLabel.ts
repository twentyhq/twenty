import { type FieldMetadataItemOption } from '@/object-metadata/types/FieldMetadataItem';
import { computeOptionValueFromLabel } from '@/object-metadata/utils/computeOptionValueFromLabel';

export const findSelectOptionMatchingLabel = ({
  options,
  label,
}: {
  options: FieldMetadataItemOption[];
  label: string;
}): FieldMetadataItemOption | undefined =>
  options.find(
    (option) => option.label.toLowerCase() === label.toLowerCase(),
  ) ??
  options.find((option) => option.value === computeOptionValueFromLabel(label));
