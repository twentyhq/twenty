import { type InstagramSettings } from 'src/types/instagram-settings.type';

type InstagramImportSettings = Pick<
  InstagramSettings,
  'importPolicy' | 'selectedChats' | 'contactAutoCreationPolicy'
>;

const getSelectedChatIds = ({
  selectedChats,
}: Pick<InstagramSettings, 'selectedChats'>): string =>
  selectedChats
    .map(({ id }) => id)
    .sort()
    .join(',');

export const hasInstagramImportSettingChanged = ({
  previous,
  next,
}: {
  previous: InstagramImportSettings;
  next: InstagramImportSettings;
}): boolean =>
  previous.importPolicy !== next.importPolicy ||
  previous.contactAutoCreationPolicy !== next.contactAutoCreationPolicy ||
  (next.importPolicy === 'SELECTED' &&
    getSelectedChatIds(previous) !== getSelectedChatIds(next));
