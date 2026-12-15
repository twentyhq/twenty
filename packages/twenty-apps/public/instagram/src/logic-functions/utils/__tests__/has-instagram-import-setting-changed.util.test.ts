import { describe, expect, it } from 'vitest';

import { DEFAULT_INSTAGRAM_SETTINGS } from 'src/constants/default-instagram-settings.constant';
import { hasInstagramImportSettingChanged } from 'src/logic-functions/utils/has-instagram-import-setting-changed.util';
import { type InstagramSettings } from 'src/types/instagram-settings.type';

const hasChanged = (update: Partial<InstagramSettings>) =>
  hasInstagramImportSettingChanged({
    previous: DEFAULT_INSTAGRAM_SETTINGS,
    next: { ...DEFAULT_INSTAGRAM_SETTINGS, ...update },
  });

describe('hasInstagramImportSettingChanged', () => {
  it.each<Partial<InstagramSettings>>([
    { importPolicy: 'ALL' },
    { importPolicy: 'CONTACTS_ONLY' },
    { contactAutoCreationPolicy: 'NONE' },
    { selectedChats: [{ id: 'chat-1', name: 'Ada' }] },
  ])('sees %o change what gets imported', (update) => {
    expect(hasChanged(update)).toBe(true);
  });

  it.each<Partial<InstagramSettings>>([{}, { importPolicy: 'SELECTED' }])(
    'sees %o leave what gets imported as it is',
    (update) => {
      expect(hasChanged(update)).toBe(false);
    },
  );

  it('ignores the selection while every conversation or every contact is imported', () => {
    expect(
      hasInstagramImportSettingChanged({
        previous: { ...DEFAULT_INSTAGRAM_SETTINGS, importPolicy: 'ALL' },
        next: {
          ...DEFAULT_INSTAGRAM_SETTINGS,
          importPolicy: 'ALL',
          selectedChats: [{ id: 'chat-1', name: 'Ada' }],
        },
      }),
    ).toBe(false);
  });

  it('ignores the order and the names of the selected conversations', () => {
    expect(
      hasInstagramImportSettingChanged({
        previous: {
          ...DEFAULT_INSTAGRAM_SETTINGS,
          selectedChats: [
            { id: 'chat-1', name: 'Ada' },
            { id: 'chat-2', name: 'Grace' },
          ],
        },
        next: {
          ...DEFAULT_INSTAGRAM_SETTINGS,
          selectedChats: [
            { id: 'chat-2', name: 'Grace Hopper' },
            { id: 'chat-1', name: 'Ada' },
          ],
        },
      }),
    ).toBe(false);
  });
});
