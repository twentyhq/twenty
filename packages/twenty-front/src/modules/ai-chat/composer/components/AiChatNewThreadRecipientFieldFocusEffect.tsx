import { useEffect } from 'react';

import { aiChatNewThreadRecipientFieldShouldFocusState } from '@/ai-chat/composer/states/aiChatNewThreadRecipientFieldShouldFocusState';
import { useAtomState } from '@/ui/utilities/state/jotai/hooks/useAtomState';

type AiChatNewThreadRecipientFieldFocusEffectProps = {
  onFocusRequested: () => void;
};

export const AiChatNewThreadRecipientFieldFocusEffect = ({
  onFocusRequested,
}: AiChatNewThreadRecipientFieldFocusEffectProps) => {
  const [
    aiChatNewThreadRecipientFieldShouldFocus,
    setAiChatNewThreadRecipientFieldShouldFocus,
  ] = useAtomState(aiChatNewThreadRecipientFieldShouldFocusState);

  useEffect(() => {
    if (!aiChatNewThreadRecipientFieldShouldFocus) {
      return;
    }

    setAiChatNewThreadRecipientFieldShouldFocus(false);
    onFocusRequested();
  }, [
    aiChatNewThreadRecipientFieldShouldFocus,
    setAiChatNewThreadRecipientFieldShouldFocus,
    onFocusRequested,
  ]);

  return null;
};
