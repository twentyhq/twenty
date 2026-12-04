import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { act, render, screen } from '@testing-library/react';
import { Provider as JotaiProvider } from 'jotai';
import { SOURCE_LOCALE } from 'twenty-shared/translations';

import { AiChatNewThreadRecipientField } from '@/ai-chat/composer/components/AiChatNewThreadRecipientField';
import { AI_CHAT_NEW_THREAD_DEFAULT_RECIPIENTS } from '@/ai-chat/composer/constants/AiChatNewThreadDefaultRecipients';
import { aiChatComposerNewThreadRecipientsFamilyState } from '@/ai-chat/composer/states/aiChatComposerNewThreadRecipientsFamilyState';
import { aiChatNewThreadRecipientFieldShouldFocusFamilyState } from '@/ai-chat/composer/states/aiChatNewThreadRecipientFieldShouldFocusFamilyState';
import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import {
  jotaiStore,
  resetJotaiStore,
} from '@/ui/utilities/state/jotai/jotaiStore';
import { messages } from '~/locales/generated/en';
import { mockedWorkspaceMemberData } from '~/testing/mock-data/users';

i18n.load({ [SOURCE_LOCALE]: messages });
i18n.activate(SOURCE_LOCALE);

const NEW_THREAD_ID = '20202020-0000-4000-8000-0000000000bb';
const shouldFocusAtom =
  aiChatNewThreadRecipientFieldShouldFocusFamilyState.atomFamily({
    threadId: NEW_THREAD_ID,
  });

const renderField = () => {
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
    jotaiStore.set(
      aiChatComposerNewThreadRecipientsFamilyState.atomFamily(NEW_THREAD_ID),
      AI_CHAT_NEW_THREAD_DEFAULT_RECIPIENTS,
    );
    jotaiStore.set(currentWorkspaceMemberState.atom, mockedWorkspaceMemberData);
    jotaiStore.set(currentWorkspaceMembersState.atom, [
      mockedWorkspaceMemberData,
    ]);
  });

  it('focuses the input and opens the suggestions when focus was requested before it mounted', () => {
    jotaiStore.set(shouldFocusAtom, true);

    const input = renderField();

    expect(input).toHaveFocus();
    expect(input).toHaveAttribute('aria-expanded', 'true');
    expect(jotaiStore.get(shouldFocusAtom)).toBe(false);
  });

  it('leaves the input alone when no focus was requested', () => {
    const input = renderField();

    expect(input).not.toHaveFocus();
    expect(input).toHaveAttribute('aria-expanded', 'false');
  });

  it('focuses the input and opens the suggestions when focus is requested while mounted', () => {
    const input = renderField();

    act(() => {
      jotaiStore.set(shouldFocusAtom, true);
    });

    expect(input).toHaveFocus();
    expect(input).toHaveAttribute('aria-expanded', 'true');
    expect(jotaiStore.get(shouldFocusAtom)).toBe(false);
  });
});
