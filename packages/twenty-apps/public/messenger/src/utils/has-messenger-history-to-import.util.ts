import { type MessengerSettings } from 'src/types/messenger-settings.type';

export const hasMessengerHistoryToImport = ({
  importPolicy,
  selectedChats,
}: Pick<MessengerSettings, 'importPolicy' | 'selectedChats'>): boolean =>
  importPolicy !== 'SELECTED' || selectedChats.length > 0;
