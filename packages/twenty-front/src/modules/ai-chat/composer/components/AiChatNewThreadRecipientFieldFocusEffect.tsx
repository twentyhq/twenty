import { type RefObject, useEffect } from 'react';

import { aiChatNewThreadRecipientFieldShouldFocusState } from '@/ai-chat/composer/states/aiChatNewThreadRecipientFieldShouldFocusState';
import { useOpenDropdown } from '@/ui/layout/dropdown/hooks/useOpenDropdown';
import { useAtomState } from '@/ui/utilities/state/jotai/hooks/useAtomState';

type AiChatNewThreadRecipientFieldFocusEffectProps = {
  inputRef: RefObject<HTMLInputElement | null>;
  suggestionsDropdownId: string;
};

export const AiChatNewThreadRecipientFieldFocusEffect = ({
  inputRef,
  suggestionsDropdownId,
}: AiChatNewThreadRecipientFieldFocusEffectProps) => {
  const [
    aiChatNewThreadRecipientFieldShouldFocus,
    setAiChatNewThreadRecipientFieldShouldFocus,
  ] = useAtomState(aiChatNewThreadRecipientFieldShouldFocusState);
  const { openDropdown } = useOpenDropdown();

  useEffect(() => {
    if (!aiChatNewThreadRecipientFieldShouldFocus) {
      return;
    }

    setAiChatNewThreadRecipientFieldShouldFocus(false);
    inputRef.current?.focus();
    openDropdown({
      dropdownComponentInstanceIdFromProps: suggestionsDropdownId,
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
