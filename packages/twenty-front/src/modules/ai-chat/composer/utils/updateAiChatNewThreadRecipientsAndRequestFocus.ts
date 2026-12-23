import { type createStore } from 'jotai';

import { getSwitchedAiChatNewThreadRecipients } from '@/ai-chat/composer/utils/getSwitchedAiChatNewThreadRecipients';
import { hasAiChatNewThreadRecipients } from '@/ai-chat/composer/utils/hasAiChatNewThreadRecipients';
import { aiChatComposerNewThreadRecipientsFamilyState } from '@/ai-chat/composer/states/aiChatComposerNewThreadRecipientsFamilyState';
import { aiChatNewThreadRecipientFieldShouldFocusFamilyState } from '@/ai-chat/composer/states/aiChatNewThreadRecipientFieldShouldFocusFamilyState';
import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';
import { aiChatComposerShouldFocusFamilyState } from '@/ai-chat/states/composer/aiChatComposerShouldFocusFamilyState';

export const updateAiChatNewThreadRecipientsAndRequestFocus = ({
  store,
  channelId = null,
  directMessageWorkspaceMemberIds,
}: {
  store: ReturnType<typeof createStore>;
  channelId?: string | null;
  directMessageWorkspaceMemberIds?: string[];
}) => {
  const newAiChatThreadId = store.get(newAiChatThreadIdState.atom);
  const newThreadRecipientsAtom =
    aiChatComposerNewThreadRecipientsFamilyState.atomFamily(newAiChatThreadId);
  const newThreadRecipients = getSwitchedAiChatNewThreadRecipients({
    recipients: store.get(newThreadRecipientsAtom),
    channelId,
    directMessageWorkspaceMemberIds,
  });
  const shouldFocusFamilyState = hasAiChatNewThreadRecipients(
    newThreadRecipients,
  )
    ? aiChatComposerShouldFocusFamilyState
    : aiChatNewThreadRecipientFieldShouldFocusFamilyState;

  store.set(newThreadRecipientsAtom, newThreadRecipients);
  store.set(
    shouldFocusFamilyState.atomFamily({ threadId: newAiChatThreadId }),
    true,
  );
};
