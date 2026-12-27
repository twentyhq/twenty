import { useRef } from 'react';
import { useFormContext } from 'react-hook-form';
import { isDefined } from 'twenty-shared/utils';

import { type SettingsDataModelFieldSelectFormValues } from '@/settings/data-model/fields/forms/select/components/SettingsDataModelFieldSelectForm';
import { type SelectOptionInputColumn } from '@/settings/data-model/fields/forms/select/types/SelectOptionInputColumn';
import { getSelectOptionInputId } from '@/settings/data-model/fields/forms/select/utils/inline-editing/getSelectOptionInputId';
import { splitSelectOptionsByIsActive } from '@/settings/data-model/fields/forms/select/utils/splitSelectOptionsByIsActive';

export const useSelectOptionInputNavigation = ({
  disabled,
  onRemoveOption,
}: {
  disabled: boolean;
  onRemoveOption: (optionId: string) => void;
}) => {
  const addOptionButtonRef = useRef<HTMLButtonElement>(null);
  const { getValues } =
    useFormContext<SettingsDataModelFieldSelectFormValues>();

  const focusOptionInput = ({
    optionId,
    column,
  }: {
    optionId: string;
    column: SelectOptionInputColumn;
  }) => {
    document
      .getElementById(getSelectOptionInputId({ optionId, column }))
      ?.focus();
  };

  const getAdjacentOptions = (optionId: string) => {
    const { activeOptions } = splitSelectOptionsByIsActive(
      getValues('options'),
    );
    const optionIndex = activeOptions.findIndex(({ id }) => id === optionId);

    if (optionIndex === -1) {
      return;
    }

    return {
      previous: activeOptions[optionIndex - 1],
      next: activeOptions[optionIndex + 1],
    };
  };

  const handleMoveFocus = ({
    optionId,
    direction,
    column,
  }: {
    optionId: string;
    direction: 'previous' | 'next';
    column: SelectOptionInputColumn;
  }) => {
    const optionToFocus = getAdjacentOptions(optionId)?.[direction];

    if (isDefined(optionToFocus)) {
      focusOptionInput({ optionId: optionToFocus.id, column });
    }
  };

  const handleEmptyLabelBackspace = (optionId: string) => {
    if (disabled) {
      return;
    }

    const adjacentOptions = getAdjacentOptions(optionId);

    if (!isDefined(adjacentOptions)) {
      return;
    }

    const optionToFocus = adjacentOptions.previous ?? adjacentOptions.next;

    if (isDefined(optionToFocus)) {
      focusOptionInput({ optionId: optionToFocus.id, column: 'label' });
    } else {
      addOptionButtonRef.current?.focus();
    }

    onRemoveOption(optionId);
  };

  return { addOptionButtonRef, handleMoveFocus, handleEmptyLabelBackspace };
};
