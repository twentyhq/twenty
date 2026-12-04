import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { act, render, screen } from '@testing-library/react';
import { Provider as JotaiProvider } from 'jotai';
import { SOURCE_LOCALE } from 'twenty-shared/translations';

import { AiChatNewThreadRecipientField } from '@/ai-chat/composer/components/AiChatNewThreadRecipientField';
import { AI_CHAT_FOCUS_NEW_THREAD_RECIPIENT_FIELD_EVENT_NAME } from '@/ai-chat/composer/constants/AiChatFocusNewThreadRecipientFieldEventName';
import { AI_CHAT_NEW_THREAD_DEFAULT_RECIPIENTS } from '@/ai-chat/composer/constants/AiChatNewThreadDefaultRecipients';
import { aiChatComposerNewThreadRecipientsFamilyState } from '@/ai-chat/composer/states/aiChatComposerNewThreadRecipientsFamilyState';
import { type AiChatNewThreadRecipients } from '@/ai-chat/composer/types/AiChatNewThreadRecipients';
import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import { dispatchBrowserEvent } from '@/browser-event/utils/dispatchBrowserEvent';
import {
  jotaiStore,
  resetJotaiStore,
} from '@/ui/utilities/state/jotai/jotaiStore';
import { messages } from '~/locales/generated/en';
import { mockedWorkspaceMemberData } from '~/testing/mock-data/users';

i18n.load({ [SOURCE_LOCALE]: messages });
i18n.activate(SOURCE_LOCALE);

const NEW_THREAD_ID = '20202020-0000-4000-8000-0000000000bb';
const NO_RECIPIENTS: AiChatNewThreadRecipients = {
  channelId: null,
  isAssistantParticipant: false,
  recipientWorkspaceMemberIds: [],
};

const renderFieldWith = (recipients: AiChatNewThreadRecipients) => {
  jotaiStore.set(
    aiChatComposerNewThreadRecipientsFamilyState.atomFamily(NEW_THREAD_ID),
    recipients,
  );

  render(
    <JotaiProvider store={jotaiStore}>
      <I18nProvider i18n={i18n}>
        <AiChatNewThreadRecipientField />
      </I18nProvider>
    </JotaiProvider>,
  );

  return screen.getByRole('combobox', { name: 'Add people or a channel' });
};

describe('AiChatNewThreadRecipientField', () => {
  beforeEach(() => {
    resetJotaiStore();
    jotaiStore.set(newAiChatThreadIdState.atom, NEW_THREAD_ID);
    jotaiStore.set(currentWorkspaceMemberState.atom, mockedWorkspaceMemberData);
    jotaiStore.set(currentWorkspaceMembersState.atom, [
      mockedWorkspaceMemberData,
    ]);
  });

  it('focuses the input and opens the suggestions when it mounts without a recipient', () => {
    const input = renderFieldWith(NO_RECIPIENTS);

    expect(input).toHaveFocus();
    expect(input).toHaveAttribute('aria-expanded', 'true');
  });

  it('leaves the input alone when it mounts with a recipient', () => {
    const input = renderFieldWith(AI_CHAT_NEW_THREAD_DEFAULT_RECIPIENTS);

    expect(input).not.toHaveFocus();
    expect(input).toHaveAttribute('aria-expanded', 'false');
  });

  it('focuses the input and opens the suggestions when asked to while mounted', () => {
    const input = renderFieldWith(AI_CHAT_NEW_THREAD_DEFAULT_RECIPIENTS);

    act(() => {
      jotaiStore.set(
        aiChatComposerNewThreadRecipientsFamilyState.atomFamily(NEW_THREAD_ID),
        NO_RECIPIENTS,
      );
      dispatchBrowserEvent(AI_CHAT_FOCUS_NEW_THREAD_RECIPIENT_FIELD_EVENT_NAME);
    });

    expect(input).toHaveFocus();
    expect(input).toHaveAttribute('aria-expanded', 'true');
  });
});
