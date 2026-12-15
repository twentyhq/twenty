import { describe, expect, it } from 'vitest';

import { DEFAULT_TELEGRAM_SETTINGS } from 'src/constants/default-telegram-settings.constant';
import { hasTelegramImportSettingChanged } from 'src/logic-functions/utils/has-telegram-import-setting-changed.util';
import { type TelegramSettings } from 'src/types/telegram-settings.type';

const hasChanged = (update: Partial<TelegramSettings>) =>
  hasTelegramImportSettingChanged({
    previous: DEFAULT_TELEGRAM_SETTINGS,
    next: { ...DEFAULT_TELEGRAM_SETTINGS, ...update },
  });

describe('hasTelegramImportSettingChanged', () => {
  it.each<Partial<TelegramSettings>>([
    { importPolicy: 'ALL' },
    { importPolicy: 'CONTACTS_ONLY' },
    { contactAutoCreationPolicy: 'NONE' },
    { selectedChats: [{ id: 'chat-1', name: 'Ada' }] },
  ])('sees %o change what gets imported', (update) => {
    expect(hasChanged(update)).toBe(true);
  });

  it.each<Partial<TelegramSettings>>([{}, { importPolicy: 'SELECTED' }])(
    'sees %o leave what gets imported as it is',
    (update) => {
      expect(hasChanged(update)).toBe(false);
    },
  );

  it('ignores the selection while every conversation or every contact is imported', () => {
    expect(
      hasTelegramImportSettingChanged({
        previous: { ...DEFAULT_TELEGRAM_SETTINGS, importPolicy: 'ALL' },
        next: {
          ...DEFAULT_TELEGRAM_SETTINGS,
          importPolicy: 'ALL',
          selectedChats: [{ id: 'chat-1', name: 'Ada' }],
        },
      }),
    ).toBe(false);
  });

  it('ignores the order and the names of the selected conversations', () => {
    expect(
      hasTelegramImportSettingChanged({
        previous: {
          ...DEFAULT_TELEGRAM_SETTINGS,
          selectedChats: [
            { id: 'chat-1', name: 'Ada' },
            { id: 'chat-2', name: 'Grace' },
          ],
        },
        next: {
          ...DEFAULT_TELEGRAM_SETTINGS,
          selectedChats: [
            { id: 'chat-2', name: 'Grace Hopper' },
            { id: 'chat-1', name: 'Ada' },
          ],
        },
      }),
    ).toBe(false);
  });
});
