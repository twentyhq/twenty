import { type ClipboardEvent, type KeyboardEvent, useContext } from 'react';
import { doNotTranslate } from 'twenty-shared/i18n';

import { useNumberFormat } from '@/localization/hooks/useNumberFormat';
import { FieldInputEventContext } from '@/object-record/record-field/ui/contexts/FieldInputEventContext';
import { useNumberField } from '@/object-record/record-field/ui/meta-types/hooks/useNumberField';
import { getNumberValueToPersist } from '@/object-record/record-field/ui/meta-types/input/utils/getNumberValueToPersist';
import { RecordFieldComponentInstanceContext } from '@/object-record/record-field/ui/states/contexts/RecordFieldComponentInstanceContext';
import { recordFieldInputIsFieldInErrorComponentState } from '@/object-record/record-field/ui/states/recordFieldInputIsFieldInErrorComponentState';
import { FieldInputContainer } from '@/ui/field/input/components/FieldInputContainer';
import { StyledFieldInputSuffix } from '@/ui/field/input/components/StyledFieldInputSuffix';
import { TextInput } from '@/ui/field/input/components/TextInput';
import { useAvailableComponentInstanceIdOrThrow } from '@/ui/utilities/state/component-state/hooks/useAvailableComponentInstanceIdOrThrow';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';

export const NumberFieldInput = () => {
  const { fieldDefinition, draftValue, setDraftValue } = useNumberField();
  const isPercentage = fieldDefinition.metadata.settings?.type === 'percentage';

  const { onEnter, onEscape, onClickOutside, onTab, onShiftTab } = useContext(
    FieldInputEventContext,
  );

  const instanceId = useAvailableComponentInstanceIdOrThrow(
    RecordFieldComponentInstanceContext,
  );

  const { numberFormat } = useNumberFormat();

  const setRecordFieldInputIsFieldInError = useSetAtomComponentState(
    recordFieldInputIsFieldInErrorComponentState,
  );

  const getNumberValueToPersistFromText = (newText: string) =>
    getNumberValueToPersist({
      newValue: newText,
      numberType: fieldDefinition.metadata.settings?.type,
      numberFormat,
    });

  const submitIfValid = ({
    newText,
    submit,
  }: {
    newText: string;
    submit: (newValue: number | null) => void;
  }) => {
    const persistResult = getNumberValueToPersistFromText(newText);

    if (!persistResult.success) {
      setRecordFieldInputIsFieldInError(true);
      return;
    }

    setRecordFieldInputIsFieldInError(false);
    submit(persistResult.value);
  };

  const handleEnter = (newText: string) => {
    submitIfValid({
      newText,
      submit: (newValue) => onEnter?.({ newValue, skipPersist: false }),
    });
  };

  const handleEscape = (newText: string) => {
    const persistResult = getNumberValueToPersistFromText(newText);

    setRecordFieldInputIsFieldInError(false);
    onEscape?.(
      persistResult.success
        ? { newValue: persistResult.value, skipPersist: false }
        : { skipPersist: true },
    );
  };

  const handleClickOutside = (
    event: MouseEvent | TouchEvent,
    newText: string,
  ) => {
    submitIfValid({
      newText,
      submit: (newValue) =>
        onClickOutside?.({ newValue, skipPersist: false, event }),
    });
  };

  const handleTab = (newText: string) => {
    submitIfValid({
      newText,
      submit: (newValue) => onTab?.({ newValue, skipPersist: false }),
    });
  };

  const handleShiftTab = (newText: string) => {
    submitIfValid({
      newText,
      submit: (newValue) => onShiftTab?.({ newValue, skipPersist: false }),
    });
  };

  const handleChange = (newText: string) => {
    setRecordFieldInputIsFieldInError(false);
    setDraftValue(newText);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (isPercentage && event.key === '%') {
      event.preventDefault();
    }
  };

  const handlePaste = (event: ClipboardEvent<HTMLDivElement>) => {
    const input = event.target;
    const pastedText = event.clipboardData.getData('text').trim();

    if (
      !isPercentage ||
      !(input instanceof HTMLInputElement) ||
      !pastedText.endsWith('%')
    ) {
      return;
    }

    event.preventDefault();

    const selectionStart = input.selectionStart ?? input.value.length;
    const selectionEnd = input.selectionEnd ?? input.value.length;

    setDraftValue(
      input.value.slice(0, selectionStart) +
        pastedText.slice(0, -1).trim() +
        input.value.slice(selectionEnd),
    );
  };

  return (
    <FieldInputContainer onKeyDown={handleKeyDown} onPaste={handlePaste}>
      <TextInput
        instanceId={instanceId}
        placeholder={fieldDefinition.metadata.placeHolder}
        autoFocus
        value={draftValue?.toString() ?? ''}
        onClickOutside={handleClickOutside}
        onEnter={handleEnter}
        onEscape={handleEscape}
        onShiftTab={handleShiftTab}
        onTab={handleTab}
        onChange={handleChange}
        copyButton={!isPercentage}
      />
      {isPercentage && (
        <StyledFieldInputSuffix
          data-globally-prevent-click-outside="true"
          onMouseDown={(event) => event.preventDefault()}
        >
          {doNotTranslate('%')}
        </StyledFieldInputSuffix>
      )}
    </FieldInputContainer>
  );
};
