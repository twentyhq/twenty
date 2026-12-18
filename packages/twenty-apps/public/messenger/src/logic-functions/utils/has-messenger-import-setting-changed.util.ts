import { type MessengerSettings } from 'src/types/messenger-settings.type';

type MessengerImportSettings = Pick<
  MessengerSettings,
  'importPolicy' | 'selectedChats' | 'contactAutoCreationPolicy'
>;

const getSelectedChatIds = ({
  selectedChats,
}: Pick<MessengerSettings, 'selectedChats'>): string =>
  selectedChats
    .map(({ id }) => id)
    .sort()
    .join(',');

export const hasMessengerImportSettingChanged = ({
  previous,
  next,
}: {
  previous: MessengerImportSettings;
  next: MessengerImportSettings;
}): boolean =>
  previous.importPolicy !== next.importPolicy ||
  previous.contactAutoCreationPolicy !== next.contactAutoCreationPolicy ||
  (next.importPolicy === 'SELECTED' &&
    getSelectedChatIds(previous) !== getSelectedChatIds(next));
