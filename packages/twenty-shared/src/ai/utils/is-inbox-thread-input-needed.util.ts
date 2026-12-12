import { type InboxThreadFacts } from '@/ai/types/InboxThreadFacts';
import { getInboxThreadChannelStatus } from '@/ai/utils/get-inbox-thread-channel-status.util';
import { getInboxThreadQuestionOwnerId } from '@/ai/utils/get-inbox-thread-question-owner-id.util';
import { isDefined } from '@/utils/validation/isDefined';

export const isInboxThreadInputNeeded = (facts: InboxThreadFacts): boolean =>
  isDefined(facts.pendingQuestionMessageId) &&
  getInboxThreadQuestionOwnerId(facts) === facts.workspaceMemberId &&
  (!isDefined(facts.channelId) ||
    getInboxThreadChannelStatus(facts) === 'OPEN');
