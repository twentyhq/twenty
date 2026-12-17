import { type ClipboardEvent, type KeyboardEvent, useState } from 'react';
import { Key } from 'ts-key-enum';
import { isDefined } from 'twenty-shared/utils';

import { type SelectOptionInputColumn } from '@/settings/data-model/fields/forms/select/types/SelectOptionInputColumn';
import { parseSelectOptionLabelsFromText } from '@/settings/data-model/fields/forms/select/utils/parseSelectOptionLabelsFromText';
import { isKeyboardEventComposing } from '@/ui/utilities/hotkey/utils/isKeyboardEventComposing';

export const useSelectOptionRowInputHandlers = ({
  optionLabel,
  canRemove,
  onEmptyLabelBackspace,
  onLabelsPaste,
  onMoveFocus,
}: {
  optionLabel: string;
  canRemove: boolean;
  onEmptyLabelBackspace?: () => void;
  onLabelsPaste?: (params: {
    labels: string[];
    shouldReplaceLabel: boolean;
  }) => void;
  onMoveFocus?: (params: {
    direction: 'previous' | 'next';
    column: SelectOptionInputColumn;
  }) => void;
}) => {
  const [hasBackspaceStartedHere, setHasBackspaceStartedHere] = useState(false);

  const handleMoveFocusKeyDown = ({
    event,
    column,
  }: {
    event: KeyboardEvent<HTMLInputElement>;
    column: SelectOptionInputColumn;
  }) => {
    if (event.key !== Key.ArrowUp && event.key !== Key.ArrowDown) {
      return;
    }

    event.preventDefault();
    onMoveFocus?.({
      direction: event.key === Key.ArrowUp ? 'previous' : 'next',
      column,
    });
  };

  const handleLabelKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (isKeyboardEventComposing(event.nativeEvent)) {
      return;
    }

    if (event.key !== Key.Backspace) {
      handleMoveFocusKeyDown({ event, column: 'label' });
      return;
    }

    if (event.repeat) {
      if (!hasBackspaceStartedHere) {
        event.preventDefault();
      }
      return;
    }

    setHasBackspaceStartedHere(true);

    if (optionLabel === '' && canRemove) {
      event.preventDefault();
      onEmptyLabelBackspace?.();
    }
  };

  const handleLabelBlur = () => setHasBackspaceStartedHere(false);

  const handleDescriptionKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (isKeyboardEventComposing(event.nativeEvent)) {
      return;
    }

    handleMoveFocusKeyDown({ event, column: 'description' });
  };

  const handleLabelPaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const pastedLabels = parseSelectOptionLabelsFromText(
      event.clipboardData.getData('text'),
    );

    if (pastedLabels.length < 2 || !isDefined(onLabelsPaste)) {
      return;
    }

    event.preventDefault();

    const { selectionStart, selectionEnd, value } = event.currentTarget;

    onLabelsPaste({
      labels: pastedLabels,
      shouldReplaceLabel: selectionStart === 0 && selectionEnd === value.length,
    });
  };

  return {
    handleLabelKeyDown,
    handleLabelBlur,
    handleLabelPaste,
    handleDescriptionKeyDown,
  };
};
