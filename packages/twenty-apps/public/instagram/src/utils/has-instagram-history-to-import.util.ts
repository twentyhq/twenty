import { type InstagramSettings } from 'src/types/instagram-settings.type';

export const hasInstagramHistoryToImport = ({
  importPolicy,
  selectedChats,
}: Pick<InstagramSettings, 'importPolicy' | 'selectedChats'>): boolean =>
  importPolicy !== 'SELECTED' || selectedChats.length > 0;
