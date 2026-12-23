import { type TelegramSettings } from 'src/types/telegram-settings.type';

type TelegramImportSettings = Pick<
  TelegramSettings,
  'importPolicy' | 'selectedChats' | 'contactAutoCreationPolicy'
>;

const getSelectedChatIds = ({
  selectedChats,
}: Pick<TelegramSettings, 'selectedChats'>): string =>
  selectedChats
    .map(({ id }) => id)
    .sort()
    .join(',');

export const hasTelegramImportSettingChanged = ({
  previous,
  next,
}: {
  previous: TelegramImportSettings;
  next: TelegramImportSettings;
}): boolean =>
  previous.importPolicy !== next.importPolicy ||
  previous.contactAutoCreationPolicy !== next.contactAutoCreationPolicy ||
  (next.importPolicy === 'SELECTED' &&
    getSelectedChatIds(previous) !== getSelectedChatIds(next));
