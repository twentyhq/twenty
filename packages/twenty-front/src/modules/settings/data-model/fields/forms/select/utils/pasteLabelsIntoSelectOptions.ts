import { isDefined } from 'twenty-shared/utils';

import { type FieldMetadataItemOption } from '@/object-metadata/types/FieldMetadataItem';
import { generateNewSelectOptionsFromLabels } from '@/settings/data-model/fields/forms/select/utils/generateNewSelectOptionsFromLabels';
import { insertSelectOptions } from '@/settings/data-model/fields/forms/select/utils/insertSelectOptions';
import { renameSelectOption } from '@/settings/data-model/fields/forms/select/utils/renameSelectOption';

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
}): { options: FieldMetadataItemOption[]; lastNewOptionId?: string } => {
  const pastedIntoOption = options.find(({ id }) => id === optionId);

  if (!isDefined(pastedIntoOption)) {
    return { options };
  }

  const replacementLabel = shouldReplaceLabel
    ? generateNewSelectOptionsFromLabels({
        options: options.filter(({ id }) => id !== optionId),
        labels,
      }).at(0)?.label
    : undefined;
  const renamedOption = isDefined(replacementLabel)
    ? renameSelectOption({
        option: pastedIntoOption,
        label: replacementLabel,
        isApiValueReadOnly,
      })
    : pastedIntoOption;
  const optionsAfterRename = options.map((option) =>
    option.id === optionId ? renamedOption : option,
  );
  const newOptions = generateNewSelectOptionsFromLabels({
    options: optionsAfterRename,
    labels,
  });

  return {
    options: insertSelectOptions({
      options: optionsAfterRename,
      newOptions,
      afterOptionId: optionId,
    }),
    lastNewOptionId: newOptions.at(-1)?.id,
  };
};
