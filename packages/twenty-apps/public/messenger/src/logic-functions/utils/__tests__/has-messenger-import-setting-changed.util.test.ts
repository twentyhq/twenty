import { describe, expect, it } from 'vitest';

import { DEFAULT_MESSENGER_SETTINGS } from 'src/constants/messenger-settings.constant';
import { hasMessengerImportSettingChanged } from 'src/logic-functions/utils/has-messenger-import-setting-changed.util';
import { type MessengerSettings } from 'src/types/messenger-settings.type';

const hasChanged = (update: Partial<MessengerSettings>) =>
  hasMessengerImportSettingChanged({
    previous: DEFAULT_MESSENGER_SETTINGS,
    next: { ...DEFAULT_MESSENGER_SETTINGS, ...update },
  });

describe('hasMessengerImportSettingChanged', () => {
  it.each<Partial<MessengerSettings>>([
    { importPolicy: 'ALL' },
    { importPolicy: 'CONTACTS_ONLY' },
    { contactAutoCreationPolicy: 'NONE' },
    { selectedChats: [{ id: 'chat-1', name: 'Ada' }] },
  ])('sees %o change what gets imported', (update) => {
    expect(hasChanged(update)).toBe(true);
  });

  it.each<Partial<MessengerSettings>>([{}, { importPolicy: 'SELECTED' }])(
    'sees %o leave what gets imported as it is',
    (update) => {
      expect(hasChanged(update)).toBe(false);
    },
  );

  it('ignores the selection while every conversation or every contact is imported', () => {
    expect(
      hasMessengerImportSettingChanged({
        previous: { ...DEFAULT_MESSENGER_SETTINGS, importPolicy: 'ALL' },
        next: {
          ...DEFAULT_MESSENGER_SETTINGS,
          importPolicy: 'ALL',
          selectedChats: [{ id: 'chat-1', name: 'Ada' }],
        },
      }),
    ).toBe(false);
  });

  it('ignores the order and the names of the selected conversations', () => {
    expect(
      hasMessengerImportSettingChanged({
        previous: {
          ...DEFAULT_MESSENGER_SETTINGS,
          selectedChats: [
            { id: 'chat-1', name: 'Ada' },
            { id: 'chat-2', name: 'Grace' },
          ],
        },
        next: {
          ...DEFAULT_MESSENGER_SETTINGS,
          selectedChats: [
            { id: 'chat-2', name: 'Grace Hopper' },
            { id: 'chat-1', name: 'Ada' },
          ],
        },
      }),
    ).toBe(false);
  });
});
