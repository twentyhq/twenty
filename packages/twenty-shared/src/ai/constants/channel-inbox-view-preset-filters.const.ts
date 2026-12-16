import { type ViewPresetFilter } from '@/types/ViewPresetFilter';

export const CHANNEL_INBOX_VIEW_PRESET_FILTERS = [
  'INBOX_CHANNEL_OPEN',
  'INBOX_CHANNEL_SNOOZED',
  'INBOX_CHANNEL_DONE',
] as const satisfies `${ViewPresetFilter}`[];

export type ChannelInboxViewPresetFilter =
  (typeof CHANNEL_INBOX_VIEW_PRESET_FILTERS)[number];
