import { isNumber } from '@sniptt/guards';
import { isPlainObject } from 'twenty-shared/utils';

import { INBOX_UNREAD_COUNT_QUERY } from '../../constants/AGENT_CHAT_DOCUMENTS';
import { requestGraphql } from '../requestGraphql';
import { requireFreshSession } from '../requireFreshSession';

export const fetchInboxUnreadCount = async (): Promise<number> => {
  const data = await requestGraphql<Record<string, unknown>>({
    session: await requireFreshSession(),
    endpoint: 'metadata',
    query: INBOX_UNREAD_COUNT_QUERY,
  });
  const summary = data.agentChatOpenThreadsSummary;

  return isPlainObject(summary) && isNumber(summary.unreadOpenThreadCount)
    ? summary.unreadOpenThreadCount
    : 0;
};
