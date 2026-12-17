import { msg } from '@lingui/core/macro';

import { type ToolStatusLabels } from '@/ai/types/ToolStatusLabels';

export const ACTION_TOOL_STATUS_LABELS: Record<string, ToolStatusLabels> = {
  send_email: {
    loading: msg`Sending email`,
    completed: msg`Sent email`,
  },
  draft_email: {
    loading: msg`Drafting email`,
    completed: msg`Drafted email`,
  },
  list_connected_accounts: {
    loading: msg`Listing connected accounts`,
    completed: msg`Listed connected accounts`,
  },
  search_help_center: {
    loading: msg`Searching the help center`,
    completed: msg`Searched the help center`,
  },
  share_record: {
    loading: msg`Sharing record`,
    completed: msg`Shared record`,
  },
};
