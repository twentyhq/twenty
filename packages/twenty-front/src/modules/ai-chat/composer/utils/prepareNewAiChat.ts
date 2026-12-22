import { type createStore } from 'jotai';

import { getSwitchedAiChatNewThreadRecipients } from '@/ai-chat/composer/utils/getSwitchedAiChatNewThreadRecipients';
import { hasAiChatNewThreadRecipients } from '@/ai-chat/composer/utils/hasAiChatNewThreadRecipients';
import { aiChatComposerNewThreadRecipientsFamilyState } from '@/ai-chat/composer/states/aiChatComposerNewThreadRecipientsFamilyState';
import { aiChatNewThreadRecipientFieldShouldFocusFamilyState } from '@/ai-chat/composer/states/aiChatNewThreadRecipientFieldShouldFocusFamilyState';
import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';
import { aiChatComposerShouldFocusFamilyState } from '@/ai-chat/states/composer/aiChatComposerShouldFocusFamilyState';

export const prepareNewAiChat = ({
  store,
  channelId = null,
  directMessageWorkspaceMemberIds,
}: {
  store: ReturnType<typeof createStore>;
  channelId?: string | null;
  directMessageWorkspaceMemberIds?: string[];
}) => {
  const threadId = store.get(newAiChatThreadIdState.atom);
  const recipientsAtom =
    aiChatComposerNewThreadRecipientsFamilyState.atomFamily(threadId);
  const recipients = getSwitchedAiChatNewThreadRecipients({
    recipients: store.get(recipientsAtom),
    channelId,
    directMessageWorkspaceMemberIds,
  });
  const focusState = hasAiChatNewThreadRecipients(recipients)
    ? aiChatComposerShouldFocusFamilyState
    : aiChatNewThreadRecipientFieldShouldFocusFamilyState;

  store.set(recipientsAtom, recipients);
  store.set(focusState.atomFamily({ threadId }), true);

  return threadId;
};
