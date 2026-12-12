import { type RefObject, useEffect } from 'react';

import { aiChatNewThreadRecipientFieldShouldFocusFamilyState } from '@/ai-chat/composer/states/aiChatNewThreadRecipientFieldShouldFocusFamilyState';
import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';
import { useOpenDropdown } from '@/ui/layout/dropdown/hooks/useOpenDropdown';
import { useAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

type AiChatNewThreadRecipientFieldFocusEffectProps = {
  inputRef: RefObject<HTMLInputElement | null>;
  suggestionsDropdownId: string;
};

export const AiChatNewThreadRecipientFieldFocusEffect = ({
  inputRef,
  suggestionsDropdownId,
}: AiChatNewThreadRecipientFieldFocusEffectProps) => {
  const newAiChatThreadId = useAtomStateValue(newAiChatThreadIdState);
  const [
    aiChatNewThreadRecipientFieldShouldFocus,
    setAiChatNewThreadRecipientFieldShouldFocus,
  ] = useAtomFamilyState(aiChatNewThreadRecipientFieldShouldFocusFamilyState, {
    threadId: newAiChatThreadId,
  });
  const { openDropdown } = useOpenDropdown();

  useEffect(() => {
    if (!aiChatNewThreadRecipientFieldShouldFocus) {
      return;
    }

    setAiChatNewThreadRecipientFieldShouldFocus(false);
    inputRef.current?.focus();
    queueMicrotask(() => {
      openDropdown({
        dropdownComponentInstanceIdFromProps: suggestionsDropdownId,
      });
    });
  }, [
    aiChatNewThreadRecipientFieldShouldFocus,
    setAiChatNewThreadRecipientFieldShouldFocus,
    inputRef,
    openDropdown,
    suggestionsDropdownId,
  ]);

  return null;
};
