import { STANDARD_PAGE_LAYOUT_UNIVERSAL_IDENTIFIERS as SHARED_PAGE_LAYOUTS } from 'twenty-shared/metadata';

import { withLegacyAliases } from '@/sdk/define/common/utils/with-legacy-aliases';

export const STANDARD_PAGE_LAYOUT_UNIVERSAL_IDENTIFIERS: typeof SHARED_PAGE_LAYOUTS & {
  readonly agentChatThreadRecordPage: typeof SHARED_PAGE_LAYOUTS.inboxThreadRecordPage;
} = withLegacyAliases({
  entries: SHARED_PAGE_LAYOUTS,
  aliases: {
    agentChatThreadRecordPage: SHARED_PAGE_LAYOUTS.inboxThreadRecordPage,
  },
});
