import { type INBOX_CHANNEL_SUMMARY_VIEWS } from '@/inbox/constants/InboxChannelSummaryViews';
import { type INBOX_PERSONAL_SUMMARY_VIEWS } from '@/inbox/constants/InboxPersonalSummaryViews';

export type InboxSummaryViewIds = {
  personal: Partial<
    Record<(typeof INBOX_PERSONAL_SUMMARY_VIEWS)[number]['viewName'], string>
  >;
  byChannelId: Record<
    string,
    Partial<
      Record<(typeof INBOX_CHANNEL_SUMMARY_VIEWS)[number]['viewName'], string>
    >
  >;
};
