import { isDefined } from 'twenty-shared/utils';

import { type FieldMetadataItemOption } from '@/object-metadata/types/FieldMetadataItem';
import { generateNewSelectOptionsFromLabels } from '@/settings/data-model/fields/forms/select/utils/inline-editing/generateNewSelectOptionsFromLabels';
import { insertSelectOptions } from '@/settings/data-model/fields/forms/select/utils/insertSelectOptions';

export const pasteLabelsIntoSelectOptions = ({
  options,
  optionId,
  labels,
  shouldReplaceLabel,
  isApiValueReadOnly,
}: {
  options: FieldMetadataItemOption[];
  optionId: string;
  labels: string[];
  shouldReplaceLabel: boolean;
  isApiValueReadOnly: boolean;
}): {
  options: FieldMetadataItemOption[];
  lastNewOptionId?: string;
  invalidLabels: string[];
} => {
  const pastedIntoOption = options.find(({ id }) => id === optionId);

  if (!isDefined(pastedIntoOption)) {
    return { options, invalidLabels: [] };
  }

  const { newOptions, renamedOption, invalidLabels } =
    generateNewSelectOptionsFromLabels({
      options,
      labels,
      optionToRename: shouldReplaceLabel ? pastedIntoOption : undefined,
      isApiValueReadOnly,
    });

  if (!isDefined(renamedOption) && newOptions.length === 0) {
    return { options, invalidLabels };
  }

  const optionsAfterRename = options.map((option) =>
    option.id === optionId && isDefined(renamedOption) ? renamedOption : option,
  );

  return {
    options: insertSelectOptions({
      options: optionsAfterRename,
      newOptions,
      afterOptionId: optionId,
    }),
    lastNewOptionId: newOptions.at(-1)?.id,
    invalidLabels,
  };
};
