import { CommandMenuItem } from '@/command-menu/components/CommandMenuItem';
import { useRegisterInputEvents } from '@/ui/input/hooks/useRegisterInputEvents';
import { TextInput } from '@/ui/input/components/TextInput';
import { usePushFocusItemToFocusStack } from '@/ui/utilities/focus/hooks/usePushFocusItemToFocusStack';
import { useRemoveFocusItemFromFocusStackById } from '@/ui/utilities/focus/hooks/useRemoveFocusItemFromFocusStackById';
import { currentFocusIdSelector } from '@/ui/utilities/focus/states/currentFocusIdSelector';
import { FocusComponentType } from '@/ui/utilities/focus/types/FocusComponentType';
import { styled } from '@linaria/react';
import { useStore } from 'jotai';
import { useRef, useState } from 'react';
import { type IconComponent } from 'twenty-ui/icon';

type CommandMenuItemTextInputProps = {
  id: string;
  label: string;
  Icon?: IconComponent;
  value: string;
  onChange: (value: string) => void;
  isValueValid?: (value: string) => boolean;
  placeholder?: string;
};

const StyledRightAlignedTextInputContainer = styled.div`
  & input {
    text-align: right;
  }
`;

export const CommandMenuItemTextInput = ({
  id,
  label,
  Icon,
  value,
  onChange,
  isValueValid,
  placeholder,
}: CommandMenuItemTextInputProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const focusId = `${id}-input`;
  const [draftValue, setDraftValue] = useState(value);
  const [hasError, setHasError] = useState(false);
  const store = useStore();

  const { pushFocusItemToFocusStack } = usePushFocusItemToFocusStack();
  const { removeFocusItemFromFocusStackById } =
    useRemoveFocusItemFromFocusStackById();

  const handleFocus = (event: React.FocusEvent<HTMLInputElement>) => {
    event.target.select();
    pushFocusItemToFocusStack({
      focusId,
      component: {
        type: FocusComponentType.TEXT_INPUT,
        instanceId: focusId,
      },
      globalHotkeysConfig: {
        enableGlobalHotkeysConflictingWithKeyboard: false,
      },
    });
  };

  const handleBlur = () => {
    const isInputStillFocused =
      store.get(currentFocusIdSelector.atom) === focusId;

    if (isInputStillFocused && draftValue !== value) {
      const isDraftValueValid = isValueValid?.(draftValue) ?? true;

      setHasError(!isDraftValueValid);

      if (isDraftValueValid) {
        onChange(draftValue);
      }
    }

    removeFocusItemFromFocusStackById({ focusId });
  };

  const handleEscape = () => {
    removeFocusItemFromFocusStackById({ focusId });
    setDraftValue(value);
    setHasError(false);
    inputRef.current?.blur();
  };

  const handleChange = (text: string) => {
    setDraftValue(text);
    setHasError(false);
  };

  const handleEnter = () => {
    inputRef.current?.blur();
  };

  useRegisterInputEvents<string>({
    focusId,
    inputRef: inputRef,
    inputValue: draftValue,
    onEscape: handleEscape,
    onEnter: handleEnter,
  });

  const focusInput = () => {
    inputRef.current?.focus();
  };

  return (
    <CommandMenuItem
      id={id}
      label={label}
      Icon={Icon}
      onClick={focusInput}
      RightComponent={
        <StyledRightAlignedTextInputContainer>
          <TextInput
            ref={inputRef}
            value={draftValue}
            sizeVariant="sm"
            onChange={handleChange}
            onFocus={handleFocus}
            onBlur={handleBlur}
            placeholder={placeholder}
            error={hasError ? ' ' : undefined}
            noErrorHelper
            textClickOutsideId={focusId}
          />
        </StyledRightAlignedTextInputContainer>
      }
    />
  );
};
