import { type createStore } from 'jotai';

import { aiChatComposerNewThreadRecipientsFamilyState } from '@/ai-chat/composer/states/aiChatComposerNewThreadRecipientsFamilyState';
import { getSwitchedAiChatNewThreadRecipients } from '@/ai-chat/composer/utils/getSwitchedAiChatNewThreadRecipients';
import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';

export const resetAiChatNewThreadDirectMessageRecipients = ({
  store,
  shouldKeepChannel,
}: {
  store: ReturnType<typeof createStore>;
  shouldKeepChannel: boolean;
}) => {
  store.set(
    aiChatComposerNewThreadRecipientsFamilyState.atomFamily(
      store.get(newAiChatThreadIdState.atom),
    ),
    (recipients) =>
      getSwitchedAiChatNewThreadRecipients({
        recipients,
        channelId: shouldKeepChannel ? recipients.channelId : null,
      }),
  );
};
