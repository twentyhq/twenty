import { LINKEDIN_DAILY_PROFILE_LOOKUP_LIMIT } from 'src/constants/linkedin-daily-profile-lookup-limit.constant';
import { consumeLinkedinProfileLookupOrThrow } from 'src/logic-functions/utils/consume-linkedin-profile-lookup-or-throw.util';
import { getLinkedinActionRecipientOrThrow } from 'src/logic-functions/utils/get-linkedin-action-recipient-or-throw.util';
import { getLatestUnipileUserPost } from 'src/unipile/utils/get-latest-unipile-user-post.util';

export const getLinkedinLatestPost = async ({
  recipientProfileUrl,
  unipileAccountId,
  deadlineAtMs,
}: {
  recipientProfileUrl: unknown;
  unipileAccountId: string;
  deadlineAtMs: number;
}) => {
  const { providerId } = await getLinkedinActionRecipientOrThrow({
    recipientProfileUrl,
    unipileAccountId,
    deadlineAtMs,
  });

  await consumeLinkedinProfileLookupOrThrow({
    unipileAccountId,
    dailyLimit: LINKEDIN_DAILY_PROFILE_LOOKUP_LIMIT,
  });

  return getLatestUnipileUserPost({
    accountId: unipileAccountId,
    userId: providerId,
    deadlineAtMs,
  });
};
