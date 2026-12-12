import { act, render, screen } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import { useEffect, useRef } from 'react';

import { AiChatNewThreadRecipientFieldFocusEffect } from '@/ai-chat/composer/components/AiChatNewThreadRecipientFieldFocusEffect';
import { aiChatNewThreadRecipientFieldShouldFocusFamilyState } from '@/ai-chat/composer/states/aiChatNewThreadRecipientFieldShouldFocusFamilyState';
import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';
import { useCloseAnyOpenDropdown } from '@/ui/layout/dropdown/hooks/useCloseAnyOpenDropdown';
import { isDropdownOpenComponentState } from '@/ui/layout/dropdown/states/isDropdownOpenComponentState';

const NEW_THREAD_ID = '20202020-0000-4000-8000-0000000000bb';
const SUGGESTIONS_DROPDOWN_ID = 'recipient-suggestions';

const RecipientField = () => {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <>
      <AiChatNewThreadRecipientFieldFocusEffect
        inputRef={inputRef}
        suggestionsDropdownId={SUGGESTIONS_DROPDOWN_ID}
      />
      <input ref={inputRef} aria-label="Add people or a channel" />
    </>
  );
};

const LocationChangeDropdownCloseEffect = () => {
  const { closeAnyOpenDropdown } = useCloseAnyOpenDropdown();

  useEffect(() => {
    closeAnyOpenDropdown();
  }, [closeAnyOpenDropdown]);

  return null;
};

const renderNewDirectMessageFromThread = async () => {
  const store = createStore();

  store.set(newAiChatThreadIdState.atom, NEW_THREAD_ID);
  store.set(
    aiChatNewThreadRecipientFieldShouldFocusFamilyState.atomFamily({
      threadId: NEW_THREAD_ID,
    }),
    true,
  );

  render(
    <Provider store={store}>
      <RecipientField />
      <LocationChangeDropdownCloseEffect />
    </Provider>,
  );

  await act(async () => {});

  return store;
};

describe('AiChatNewThreadRecipientFieldFocusEffect', () => {
  it('focuses the To field and keeps its suggestions open when the location change closes dropdowns', async () => {
    const store = await renderNewDirectMessageFromThread();

    expect(
      screen.getByRole('textbox', { name: 'Add people or a channel' }),
    ).toHaveFocus();
    expect(
      store.get(
        isDropdownOpenComponentState.atomFamily({
          instanceId: SUGGESTIONS_DROPDOWN_ID,
        }),
      ),
    ).toBe(true);
    expect(
      store.get(
        aiChatNewThreadRecipientFieldShouldFocusFamilyState.atomFamily({
          threadId: NEW_THREAD_ID,
        }),
      ),
    ).toBe(false);
  });
});
