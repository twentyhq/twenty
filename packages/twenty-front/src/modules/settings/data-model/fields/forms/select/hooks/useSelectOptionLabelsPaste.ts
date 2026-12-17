import { plural } from '@lingui/core/macro';
import { useFormContext } from 'react-hook-form';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';

import { type SettingsDataModelFieldSelectFormValues } from '@/settings/data-model/fields/forms/select/components/SettingsDataModelFieldSelectForm';
import { pasteLabelsIntoSelectOptions } from '@/settings/data-model/fields/forms/select/utils/inline-editing/pasteLabelsIntoSelectOptions';

export const useSelectOptionLabelsPaste = ({
  disabled,
  applicationOptionIds,
  onOptionsAdded,
  onOptionValueChange,
}: {
  disabled: boolean;
  applicationOptionIds: ReadonlySet<string>;
  onOptionsAdded: (lastNewOptionId: string) => void;
  onOptionValueChange: (params: {
    previousValue: string;
    nextValue: string;
  }) => void;
}) => {
  const { enqueueToast } = useToast();
  const { getValues, setValue: setFormValue } =
    useFormContext<SettingsDataModelFieldSelectFormValues>();

  const handleLabelsPaste = ({
    optionId,
    labels,
    shouldReplaceLabel,
  }: {
    optionId: string;
    labels: string[];
    shouldReplaceLabel: boolean;
  }) => {
    if (disabled) {
      return;
    }

    const currentOptions = getValues('options');
    const {
      options: nextOptions,
      lastNewOptionId,
      invalidLabels,
    } = pasteLabelsIntoSelectOptions({
      options: currentOptions,
      optionId,
      labels,
      shouldReplaceLabel,
      isApiValueReadOnly: applicationOptionIds.has(optionId),
    });

    if (isNonEmptyArray(invalidLabels)) {
      enqueueToast({
        status: 'warning',
        children: plural(invalidLabels.length, {
          one: 'Skipped one option with an invalid API value',
          other: 'Skipped # options with invalid API values',
        }),
        description: invalidLabels.slice(0, 3).join(', '),
      });
    }

    if (nextOptions === currentOptions) {
      return;
    }

    const previousValue = currentOptions.find(
      ({ id }) => id === optionId,
    )?.value;
    const nextValue = nextOptions.find(({ id }) => id === optionId)?.value;

    if (isDefined(lastNewOptionId)) {
      onOptionsAdded(lastNewOptionId);
    }

    setFormValue('options', nextOptions, {
      shouldDirty: true,
      shouldValidate: true,
    });

    if (isDefined(previousValue) && isDefined(nextValue)) {
      onOptionValueChange({ previousValue, nextValue });
    }
  };

  return { handleLabelsPaste };
};
