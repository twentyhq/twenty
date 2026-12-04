import { isNonEmptyString } from '@sniptt/guards';
import { type LogicFunctionExecutionContext } from 'twenty-sdk/logic-function';

import { LINKEDIN_DAILY_PROFILE_LOOKUP_LIMIT } from 'src/constants/linkedin-daily-profile-lookup-limit.constant';
import { consumeLinkedinProfileLookupOrThrow } from 'src/logic-functions/utils/consume-linkedin-profile-lookup-or-throw.util';
import { findLinkedinActionSender } from 'src/logic-functions/utils/find-linkedin-action-sender.util';
import { getLinkedinActionRecipientIdentifier } from 'src/logic-functions/utils/get-linkedin-action-recipient-identifier.util';
import { type UnipileLinkedinProfile } from 'src/unipile/types/unipile-linkedin-profile.type';
import { getUnipileLinkedinProfile } from 'src/unipile/utils/get-unipile-linkedin-profile.util';

export type LinkedinActionFailure = { success: false; error: string };

const toErrorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

export const runLinkedinProfileAction = async <TResult extends object>({
  sender,
  recipientProfileUrl,
  context,
  action,
}: {
  sender: string | undefined;
  recipientProfileUrl: string | undefined;
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>;
  action: (parameters: {
    unipileAccountId: string;
    profile: UnipileLinkedinProfile;
  }) => Promise<TResult>;
}): Promise<({ success: true } & TResult) | LinkedinActionFailure> => {
  const recipientProfileIdentifier =
    getLinkedinActionRecipientIdentifier(recipientProfileUrl);

  if (!isNonEmptyString(recipientProfileIdentifier)) {
    return {
      success: false,
      error: `"${recipientProfileUrl ?? ''}" is not a LinkedIn profile URL.`,
    };
  }

  try {
    const actionSender = await findLinkedinActionSender(sender, context);

    if ('error' in actionSender) {
      return { success: false, error: actionSender.error };
    }

    const { unipileAccountId } = actionSender;

    await consumeLinkedinProfileLookupOrThrow({
      unipileAccountId,
      dailyLimit: LINKEDIN_DAILY_PROFILE_LOOKUP_LIMIT,
    });

    const profile = await getUnipileLinkedinProfile({
      accountId: unipileAccountId,
      userId: recipientProfileIdentifier,
    });

    return { success: true, ...(await action({ unipileAccountId, profile })) };
  } catch (error) {
    return { success: false, error: toErrorMessage(error) };
  }
};
