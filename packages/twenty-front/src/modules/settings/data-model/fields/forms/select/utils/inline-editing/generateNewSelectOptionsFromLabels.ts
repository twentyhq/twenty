import { isDefined, isUpperSnakeCase } from 'twenty-shared/utils';

import { type FieldMetadataItemOption } from '@/object-metadata/types/FieldMetadataItem';
import { OPTION_VALUE_MAXIMUM_LENGTH } from '@/settings/data-model/constants/OptionValueMaximumLength';
import { findMatchingSelectOption } from '@/settings/data-model/fields/forms/select/utils/findMatchingSelectOption';
import { generateNewSelectOption } from '@/settings/data-model/fields/forms/select/utils/generateNewSelectOption';
import { renameSelectOption } from '@/settings/data-model/fields/forms/select/utils/renameSelectOption';

export const generateNewSelectOptionsFromLabels = ({
  options,
  labels,
  optionToRename,
  isApiValueReadOnly = false,
}: {
  options: FieldMetadataItemOption[];
  labels: string[];
  optionToRename?: FieldMetadataItemOption;
  isApiValueReadOnly?: boolean;
}) => {
  const takenOptions = options.filter((option) => option !== optionToRename);
  const existingOptions = [...options];
  const invalidLabels: string[] = [];
  let renamedOption: FieldMetadataItemOption | undefined;

  for (const rawLabel of labels) {
    const label = rawLabel.slice(0, OPTION_VALUE_MAXIMUM_LENGTH).trim();

    const shouldRename = isDefined(optionToRename) && !isDefined(renamedOption);
    const candidate = shouldRename
      ? renameSelectOption({
          option: optionToRename,
          label,
          isApiValueReadOnly,
        })
      : generateNewSelectOption(existingOptions, label);

    if (
      isDefined(
        findMatchingSelectOption({
          options: takenOptions,
          label: candidate.label,
          value: candidate.value,
        }),
      )
    ) {
      continue;
    }

    if (
      candidate.value.length > OPTION_VALUE_MAXIMUM_LENGTH ||
      !isUpperSnakeCase(candidate.value)
    ) {
      invalidLabels.push(label);
      continue;
    }

    takenOptions.push(candidate);

    if (shouldRename) {
      renamedOption = candidate;
      continue;
    }

    existingOptions.push(candidate);
  }

  return {
    newOptions: existingOptions.slice(options.length),
    renamedOption,
    invalidLabels,
  };
};
