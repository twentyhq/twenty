import { ViewPresetFilter } from '~/generated-metadata/graphql';

export const INBOX_CHANNEL_SUMMARY_VIEWS = [
  { viewName: 'open', presetFilter: ViewPresetFilter.INBOX_CHANNEL_OPEN },
  { viewName: 'mentions', presetFilter: ViewPresetFilter.INBOX_MENTIONS },
  { viewName: 'snoozed', presetFilter: ViewPresetFilter.INBOX_CHANNEL_SNOOZED },
  { viewName: 'done', presetFilter: ViewPresetFilter.INBOX_CHANNEL_DONE },
] as const;
