import { isNonEmptyString } from '@sniptt/guards';
import { type FieldMetadataItemOption } from '@/object-metadata/types/FieldMetadataItem';
import { isDefined } from 'twenty-shared/utils';

import { OPTION_VALUE_MAXIMUM_LENGTH } from '@/settings/data-model/constants/OptionValueMaximumLength';
import { findSelectOptionMatchingLabel } from '@/settings/data-model/fields/forms/select/utils/findSelectOptionMatchingLabel';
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
    const isAlreadyAnOption = isDefined(
      findSelectOptionMatchingLabel({ options: existingOptions, label }),
    );

    if (!isNonEmptyString(label) || isAlreadyAnOption) {
      continue;
    }

    newOptions.push(generateNewSelectOption(existingOptions, label));
  }

  return newOptions;
};
