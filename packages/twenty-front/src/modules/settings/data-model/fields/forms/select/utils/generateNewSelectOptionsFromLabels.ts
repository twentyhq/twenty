import { type FieldMetadataItemOption } from '@/object-metadata/types/FieldMetadataItem';
import { computeOptionValueFromLabel } from '@/object-metadata/utils/computeOptionValueFromLabel';
import { OPTION_VALUE_MAXIMUM_LENGTH } from '@/settings/data-model/constants/OptionValueMaximumLength';
import { generateNewSelectOption } from '@/settings/data-model/fields/forms/select/utils/generateNewSelectOption';

export const generateNewSelectOptionsFromLabels = ({
  options,
  labels,
}: {
  options: FieldMetadataItemOption[];
  labels: string[];
}): FieldMetadataItemOption[] => {
  const newOptions: FieldMetadataItemOption[] = [];

  for (const rawLabel of labels) {
    const label = rawLabel.trim().slice(0, OPTION_VALUE_MAXIMUM_LENGTH).trim();
    const existingOptions = [...options, ...newOptions];
    const isAlreadyAnOption = existingOptions.some(
      (option) =>
        option.label.toLowerCase() === label.toLowerCase() ||
        option.value === computeOptionValueFromLabel(label),
    );

    if (label.length === 0 || isAlreadyAnOption) {
      continue;
    }

    newOptions.push(generateNewSelectOption(existingOptions, label));
  }

  return newOptions;
};
