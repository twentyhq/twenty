import { type WebClient } from '@slack/web-api';
import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import { SLACK_RATE_LIMIT_RETRY_BUDGET_MS } from 'src/logic-functions/constants/slack-rate-limit-retry-budget-ms';
import { type LinkableSlackRosterMember } from 'src/logic-functions/types/slack-roster-member.type';
import { isLinkableSlackRosterMember } from 'src/logic-functions/utils/is-linkable-slack-roster-member';
import { retrySlackCallWhenRateLimited } from 'src/logic-functions/utils/retry-slack-call-when-rate-limited';

const MEMBERS_PER_PAGE = 200;
const DEFAULT_MAX_PAGES = 5;

type SlackRosterMemberPredicate = (
  member: LinkableSlackRosterMember,
) => boolean;

type CollectSlackRosterMembersResult = {
  members: LinkableSlackRosterMember[];
  isTruncated: boolean;
};

export const collectSlackRosterMembers = async ({
  slackClient,
  shouldCollectMember,
  maxMembers,
  maxPages = DEFAULT_MAX_PAGES,
  rateLimitRetryBudgetMs = SLACK_RATE_LIMIT_RETRY_BUDGET_MS,
}: {
  slackClient: { users: Pick<WebClient['users'], 'list'> };
  shouldCollectMember?:
    | SlackRosterMemberPredicate
    | Promise<SlackRosterMemberPredicate>;
  maxMembers?: number;
  maxPages?: number;
  rateLimitRetryBudgetMs?: number;
}): Promise<CollectSlackRosterMembersResult> => {
  const members: LinkableSlackRosterMember[] = [];
  const seenSlackUserIds = new Set<string>();
  // one window for every page, so five rate limited pages cannot wait five times
  const rateLimitDeadlineAtMs = Date.now() + rateLimitRetryBudgetMs;
  let cursor: string | undefined;

  for (let page = 0; page < maxPages; page += 1) {
    const [response, resolvedShouldCollectMember] = await Promise.all([
      retrySlackCallWhenRateLimited({
        call: async () =>
          slackClient.users.list({
            limit: MEMBERS_PER_PAGE,
            cursor,
          }),
        budgetMs: Math.max(rateLimitDeadlineAtMs - Date.now(), 0),
      }),
      shouldCollectMember,
    ]);

    const collectiblePageMembers = (response.members ?? [])
      .filter(isLinkableSlackRosterMember)
      .filter(
        (member) =>
          !isDefined(resolvedShouldCollectMember) ||
          resolvedShouldCollectMember(member),
      );

    cursor = response.response_metadata?.next_cursor;

    for (const member of collectiblePageMembers) {
      if (seenSlackUserIds.has(member.id)) {
        continue;
      }

      if (isDefined(maxMembers) && members.length >= maxMembers) {
        return { members, isTruncated: true };
      }

      seenSlackUserIds.add(member.id);
      members.push(member);
    }

    if (isDefined(maxMembers) && members.length >= maxMembers) {
      return { members, isTruncated: isNonEmptyString(cursor) };
    }

    if (!isNonEmptyString(cursor)) {
      return { members, isTruncated: false };
    }
  }

  return { members, isTruncated: true };
};
