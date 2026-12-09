import { defineLogicFunction } from 'twenty-sdk/define';
import { type LogicFunctionExecutionContext } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { LINKEDIN_CONNECTED_ACCOUNT_INPUT_SCHEMA_PROPERTY } from 'src/constants/linkedin-connected-account-input-schema-property.constant';
import { LINKEDIN_DAILY_PROFILE_LOOKUP_LIMIT } from 'src/constants/linkedin-daily-profile-lookup-limit.constant';
import { LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS } from 'src/constants/linkedin-send-message-timeout-seconds.constant';
import { LINKEDIN_FOLLOW_COMPANY_ACTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { consumeLinkedinProfileLookupOrThrow } from 'src/logic-functions/utils/consume-linkedin-profile-lookup-or-throw.util';
import { findLinkedinActionSenderOrThrow } from 'src/logic-functions/utils/find-linkedin-action-sender-or-throw.util';
import { getLinkedinCompanyIdentifier } from 'src/logic-functions/utils/get-linkedin-company-identifier.util';
import { getLinkedinSendDeadlineAtMs } from 'src/logic-functions/utils/get-linkedin-send-deadline-at-ms.util';
import { followUnipileUser } from 'src/unipile/utils/follow-unipile-user.util';
import { getUnipileCompany } from 'src/unipile/utils/get-unipile-company.util';

type LinkedinFollowCompanyActionInput = {
  connectedAccountId?: unknown;
  companyProfileUrl?: unknown;
};

export const linkedinFollowCompanyActionHandler = async (
  { connectedAccountId, companyProfileUrl }: LinkedinFollowCompanyActionInput,
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>,
): Promise<{ status: 'followed' | 'alreadyFollowing' }> => {
  const deadlineAtMs = getLinkedinSendDeadlineAtMs();

  const { unipileAccountId } = await findLinkedinActionSenderOrThrow({
    connectedAccountId,
    context,
  });

  const companyIdentifier = getLinkedinCompanyIdentifier(companyProfileUrl);

  if (!isDefined(companyIdentifier)) {
    throw new Error(
      `"${String(companyProfileUrl ?? '')}" is not a LinkedIn company URL.`,
    );
  }

  await consumeLinkedinProfileLookupOrThrow({
    unipileAccountId,
    dailyLimit: LINKEDIN_DAILY_PROFILE_LOOKUP_LIMIT,
  });

  const company = await getUnipileCompany({
    accountId: unipileAccountId,
    companyId: companyIdentifier,
    deadlineAtMs,
  });

  // Following an already followed page fails on Unipile, which would fail re-runs on the same company
  if (company.is_following === true) {
    return { status: 'alreadyFollowing' };
  }

  await followUnipileUser({ accountId: unipileAccountId, userId: company.id });

  return { status: 'followed' };
};

export default defineLogicFunction({
  universalIdentifier: LINKEDIN_FOLLOW_COMPANY_ACTION_UNIVERSAL_IDENTIFIER,
  name: 'linkedin-follow-company-action',
  description:
    'Follows a LinkedIn company page from a connected LinkedIn account.',
  timeoutSeconds: LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS,
  workflowActionTriggerSettings: {
    label: 'Follow LinkedIn Company',
    icon: 'IconBrandLinkedin',
    inputSchema: [
      {
        type: 'object',
        properties: {
          connectedAccountId: LINKEDIN_CONNECTED_ACCOUNT_INPUT_SCHEMA_PROPERTY,
          companyProfileUrl: {
            type: 'string',
            label: 'Company (eg: twentyhq)',
          },
        },
      },
    ],
    outputSchema: [
      {
        type: 'object',
        properties: {
          status: { type: 'string' },
        },
      },
    ],
  },
  handler: linkedinFollowCompanyActionHandler,
});
