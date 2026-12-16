import { isNonEmptyString } from '@sniptt/guards';
import { isDefined, isUpperSnakeCase } from 'twenty-shared/utils';

import { type FieldMetadataItemOption } from '@/object-metadata/types/FieldMetadataItem';
import { OPTION_VALUE_MAXIMUM_LENGTH } from '@/settings/data-model/constants/OptionValueMaximumLength';
import { createSelectOptionLookup } from '@/settings/data-model/fields/forms/select/utils/createSelectOptionLookup';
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
  const lookup = createSelectOptionLookup(options);
  const existingOptions = [...options];
  const invalidLabels: string[] = [];
  let renamedOption: FieldMetadataItemOption | undefined;

  if (isDefined(optionToRename)) {
    lookup.remove(optionToRename);
  }

  for (const rawLabel of labels) {
    const label = rawLabel.trim().slice(0, OPTION_VALUE_MAXIMUM_LENGTH).trim();

    if (!isNonEmptyString(label)) {
      continue;
    }

    const shouldRename = isDefined(optionToRename) && !isDefined(renamedOption);
    const candidate = shouldRename
      ? renameSelectOption({
          option: optionToRename,
          label,
          isApiValueReadOnly,
        })
      : generateNewSelectOption(existingOptions, label);

    if (isDefined(lookup.find(candidate))) {
      continue;
    }

    if (
      candidate.value.length > OPTION_VALUE_MAXIMUM_LENGTH ||
      !isUpperSnakeCase(candidate.value)
    ) {
      invalidLabels.push(label);
      continue;
    }

    lookup.add(candidate);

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
