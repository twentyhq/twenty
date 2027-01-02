import { styled } from '@linaria/react';

import { RecordFieldComponentInstanceContext } from '@/object-record/record-field/ui/states/contexts/RecordFieldComponentInstanceContext';
import {
  type DoubleTextInputHandlers,
  useDoubleTextInput,
} from '@/ui/field/input/hooks/useDoubleTextInput';
import { TextInput } from '@/ui/input/components/TextInput';
import { useAvailableComponentInstanceIdOrThrow } from '@/ui/utilities/state/component-state/hooks/useAvailableComponentInstanceIdOrThrow';
import { isDefined } from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';
import { turnIntoEmptyStringIfWhitespacesOnly } from '~/utils/string/turnIntoEmptyStringIfWhitespacesOnly';

const StyledContainer = styled.div`
  display: flex;
  gap: ${themeCssVariables.spacing[1]};
  justify-content: inherit;
  width: 100%;
`;

const StyledTextInputWrapper = styled.div`
  max-width: 50%;
`;

type RecordTitleDoubleTextInputProps = DoubleTextInputHandlers & {
  firstValue: string;
  secondValue: string;
  firstValuePlaceholder: string;
  secondValuePlaceholder: string;
  sizeVariant?: 'xs' | 'sm' | 'md';
};

export const RecordTitleDoubleTextInput = ({
  firstValue,
  secondValue,
  firstValuePlaceholder,
  secondValuePlaceholder,
  onClickOutside,
  onEnter,
  onEscape,
  onShiftTab,
  onTab,
  onChange,
  onPaste,
  sizeVariant,
}: RecordTitleDoubleTextInputProps) => {
  const instanceId = useAvailableComponentInstanceIdOrThrow(
    RecordFieldComponentInstanceContext,
  );

  const {
    containerRef,
    firstValueInputRef,
    secondValueInputRef,
    firstInternalValue,
    secondInternalValue,
    handleChange,
    handleOnPaste,
    setFocusPosition,
  } = useDoubleTextInput({
    instanceId,
    listenerId: 'record-title-double-text-input',
    firstValue,
    secondValue,
    onClickOutside,
    onEnter,
    onEscape,
    onShiftTab,
    onTab,
    onChange,
    onPaste,
  });

  const handleClickToPreventParentClickEvents = (
    event: React.MouseEvent<HTMLInputElement>,
  ) => {
    event.stopPropagation();
    event.preventDefault();
  };

  return (
    <StyledContainer ref={containerRef}>
      <StyledTextInputWrapper>
        <TextInput
          autoGrow
          sizeVariant={sizeVariant}
          autoComplete="off"
          inheritFontStyles
          autoFocus
          onFocus={(event: React.FocusEvent<HTMLInputElement>) => {
            if (isDefined(firstInternalValue)) {
              event.target.select();
            }
            setFocusPosition('left');
          }}
          ref={firstValueInputRef}
          placeholder={firstValuePlaceholder}
          value={firstInternalValue}
          onChange={(text: string) => {
            handleChange(
              turnIntoEmptyStringIfWhitespacesOnly(text),
              secondInternalValue,
            );
          }}
          onPaste={handleOnPaste}
          onClick={handleClickToPreventParentClickEvents}
        />
      </StyledTextInputWrapper>
      <StyledTextInputWrapper>
        <TextInput
          autoGrow
          sizeVariant={sizeVariant}
          autoComplete="off"
          inheritFontStyles
          onFocus={(event: React.FocusEvent<HTMLInputElement>) => {
            if (isDefined(secondInternalValue)) {
              event.target.select();
            }
            setFocusPosition('right');
          }}
          ref={secondValueInputRef}
          placeholder={secondValuePlaceholder}
          value={secondInternalValue}
          onChange={(text: string) => {
            handleChange(
              firstInternalValue,
              turnIntoEmptyStringIfWhitespacesOnly(text),
            );
          }}
          onClick={handleClickToPreventParentClickEvents}
        />
      </StyledTextInputWrapper>
    </StyledContainer>
  );
};
