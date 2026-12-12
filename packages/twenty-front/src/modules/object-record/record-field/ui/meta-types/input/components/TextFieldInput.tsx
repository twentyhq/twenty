import { TextAreaInput } from '@/ui/field/input/components/TextAreaInput';

import { useTextField } from '@/object-record/record-field/ui/meta-types/hooks/useTextField';

import { FieldInputEventContext } from '@/object-record/record-field/ui/contexts/FieldInputEventContext';
import { RecordFieldComponentInstanceContext } from '@/object-record/record-field/ui/states/contexts/RecordFieldComponentInstanceContext';

import { FieldInputContainer } from '@/ui/field/input/components/FieldInputContainer';
import { FIELD_INPUT_ANCHOR_WIDTH_CSS_VARIABLE } from '@/ui/field/input/constants/FieldInputAnchorWidthCssVariable';
import { useAvailableComponentInstanceIdOrThrow } from '@/ui/utilities/state/component-state/hooks/useAvailableComponentInstanceIdOrThrow';
import { styled } from '@linaria/react';
import { isNonEmptyString } from '@sniptt/guards';
import { useContext, useState } from 'react';
import { turnIntoUndefinedIfWhitespacesOnly } from '~/utils/string/turnIntoUndefinedIfWhitespacesOnly';

const LONG_TEXT_MIN_LENGTH = 60;

const StyledLongTextFieldInputContainer = styled(FieldInputContainer)`
  max-width: calc(100vw - 32px);
  min-width: max(420px, var(${FIELD_INPUT_ANCHOR_WIDTH_CSS_VARIABLE}, 0px));
`;

const isLongText = (text: string | null | undefined) =>
  isNonEmptyString(text) &&
  (text.length > LONG_TEXT_MIN_LENGTH || text.includes('\n'));

export const TextFieldInput = () => {
  const { fieldDefinition, draftValue, setDraftValue } = useTextField();

  const { onEnter, onEscape, onClickOutside, onTab, onShiftTab } = useContext(
    FieldInputEventContext,
  );

  // Decided once on open so the editor does not resize while typing
  const [isOpenedWithLongText] = useState(() => isLongText(draftValue));

  const instanceId = useAvailableComponentInstanceIdOrThrow(
    RecordFieldComponentInstanceContext,
  );

  const handleEnter = (newText: string) => {
    onEnter?.({ newValue: newText.trim() });
  };

  const handleEscape = (newText: string) => {
    onEscape?.({ newValue: newText.trim() });
  };

  const handleClickOutside = (
    event: MouseEvent | TouchEvent,
    newText: string,
  ) => {
    onClickOutside?.({
      newValue: newText.trim(),
      event,
    });
  };

  const handleTab = (newText: string) => {
    onTab?.({ newValue: newText.trim() });
  };

  const handleShiftTab = (newText: string) => {
    onShiftTab?.({ newValue: newText.trim() });
  };

  const handleChange = (newText: string) => {
    setDraftValue(turnIntoUndefinedIfWhitespacesOnly(newText));
  };

  const Container = isOpenedWithLongText
    ? StyledLongTextFieldInputContainer
    : FieldInputContainer;

  return (
    <Container>
      <TextAreaInput
        instanceId={instanceId}
        placeholder={fieldDefinition.metadata.placeHolder}
        autoFocus
        value={draftValue ?? ''}
        onClickOutside={handleClickOutside}
        onEnter={handleEnter}
        onEscape={handleEscape}
        onShiftTab={handleShiftTab}
        onTab={handleTab}
        onChange={handleChange}
      />
    </Container>
  );
};
