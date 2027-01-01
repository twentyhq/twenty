import { styled } from '@linaria/react';
import { type ChangeEvent } from 'react';

import {
  type DoubleTextInputHandlers,
  useDoubleTextInput,
} from '@/ui/field/input/hooks/useDoubleTextInput';
import { FieldInputContainer } from '@/ui/field/input/components/FieldInputContainer';
import { turnIntoEmptyStringIfWhitespacesOnly } from '~/utils/string/turnIntoEmptyStringIfWhitespacesOnly';
import { StyledTextInput } from './TextInput';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledContainer = styled.div`
  display: flex;
  justify-content: space-between;
  width: 100%;

  & > input:last-child {
    border-left: 1px solid ${themeCssVariables.border.color.strong};
    padding-left: ${themeCssVariables.spacing[2]};
  }
`;

type DoubleTextInputProps = Pick<
  DoubleTextInputHandlers,
  'onEnter' | 'onEscape' | 'onClickOutside' | 'onChange'
> & {
  instanceId: string;
  firstValue: string;
  secondValue: string;
  firstValuePlaceholder: string;
  secondValuePlaceholder: string;
};

export const DoubleTextInput = ({
  instanceId,
  firstValue,
  secondValue,
  firstValuePlaceholder,
  secondValuePlaceholder,
  onClickOutside,
  onEnter,
  onEscape,
  onChange,
}: DoubleTextInputProps) => {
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
    listenerId: 'double-text-input',
    firstValue,
    secondValue,
    onClickOutside,
    onEnter,
    onEscape,
    onChange,
  });

  const handleClickToPreventParentClickEvents = (
    event: React.MouseEvent<HTMLInputElement>,
  ) => {
    event.stopPropagation();
    event.preventDefault();
    event.currentTarget.select();
  };

  return (
    <FieldInputContainer>
      <StyledContainer ref={containerRef}>
        <StyledTextInput
          autoComplete="off"
          autoFocus
          onFocus={(event) => {
            setFocusPosition('left');
            event.currentTarget.select();
          }}
          ref={firstValueInputRef}
          placeholder={firstValuePlaceholder}
          value={firstInternalValue}
          onChange={(event: ChangeEvent<HTMLInputElement>) => {
            handleChange(
              turnIntoEmptyStringIfWhitespacesOnly(event.target.value),
              secondInternalValue,
            );
          }}
          onPaste={handleOnPaste}
          onClick={handleClickToPreventParentClickEvents}
          onMouseUp={handleClickToPreventParentClickEvents}
        />
        <StyledTextInput
          autoComplete="off"
          onFocus={(event) => {
            setFocusPosition('right');
            event.currentTarget.select();
          }}
          ref={secondValueInputRef}
          placeholder={secondValuePlaceholder}
          value={secondInternalValue}
          onChange={(event: ChangeEvent<HTMLInputElement>) => {
            handleChange(
              firstInternalValue,
              turnIntoEmptyStringIfWhitespacesOnly(event.target.value),
            );
          }}
          onClick={handleClickToPreventParentClickEvents}
          onMouseUp={handleClickToPreventParentClickEvents}
        />
      </StyledContainer>
    </FieldInputContainer>
  );
};
