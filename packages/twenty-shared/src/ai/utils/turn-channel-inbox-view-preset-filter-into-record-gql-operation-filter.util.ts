import { type ChannelInboxViewPresetFilter } from '@/ai/constants/channel-inbox-view-preset-filters.const';
import { type RecordGqlOperationFilter } from '@/types/RecordGqlOperationFilter';

export const turnChannelInboxViewPresetFilterIntoRecordGqlOperationFilter = (
  presetFilter: ChannelInboxViewPresetFilter,
): RecordGqlOperationFilter => {
  if (presetFilter === 'INBOX_CHANNEL_OPEN') {
    return {
      or: [
        { channelArchivedAt: { is: 'NULL' } },
        { channelArchivedAt: { ltField: 'lastActivityAt' } },
      ],
    };
  }

  return {
    channelSnoozedUntil: {
      is: presetFilter === 'INBOX_CHANNEL_SNOOZED' ? 'NOT_NULL' : 'NULL',
    },
    or: [
      {
        channelArchivedAt: { is: 'NOT_NULL' },
        lastActivityAt: { is: 'NULL' },
      },
      { channelArchivedAt: { gteField: 'lastActivityAt' } },
    ],
  };
};
