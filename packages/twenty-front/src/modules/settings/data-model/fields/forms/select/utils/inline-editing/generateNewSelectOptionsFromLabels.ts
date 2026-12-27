import { isNonEmptyString } from '@sniptt/guards';
import { isDefined, isUpperSnakeCase } from 'twenty-shared/utils';

import { type FieldMetadataItemOption } from '@/object-metadata/types/FieldMetadataItem';
import { computeOptionValueFromLabel } from '@/object-metadata/utils/computeOptionValueFromLabel';
import { OPTION_VALUE_MAXIMUM_LENGTH } from '@/settings/data-model/constants/OptionValueMaximumLength';
import { findMatchingSelectOption } from '@/settings/data-model/fields/forms/select/utils/findMatchingSelectOption';
import { generateNewSelectOption } from '@/settings/data-model/fields/forms/select/utils/generateNewSelectOption';
import { renameSelectOption } from '@/settings/data-model/fields/forms/select/utils/renameSelectOption';

export const generateNewSelectOptionsFromLabels = ({
  options,
  labels: rawLabels,
  optionToRename: requestedOptionToRename,
  isApiValueReadOnly = false,
}: {
  options: FieldMetadataItemOption[];
  labels: string[];
  optionToRename?: FieldMetadataItemOption;
  isApiValueReadOnly?: boolean;
}) => {
  const labels = rawLabels.map((rawLabel) =>
    rawLabel.slice(0, OPTION_VALUE_MAXIMUM_LENGTH).trim(),
  );

  // Renaming an option the list still contains would relabel its records
  const isOptionToRenameInLabels =
    isNonEmptyString(requestedOptionToRename?.value) &&
    labels.some((label) =>
      isDefined(
        findMatchingSelectOption({
          options: [requestedOptionToRename],
          label,
          value: computeOptionValueFromLabel(label),
        }),
      ),
    );

  const optionToRename = isOptionToRenameInLabels
    ? undefined
    : requestedOptionToRename;

  const takenOptions = options.filter((option) => option !== optionToRename);
  const existingOptions = [...options];
  const invalidLabels: string[] = [];
  let renamedOption: FieldMetadataItemOption | undefined;

  for (const label of labels) {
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
