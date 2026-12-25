import { defineLogicFunction } from 'twenty-sdk/define';
import { type LogicFunctionExecutionContext } from 'twenty-sdk/logic-function';

import { LINKEDIN_COMPANY_TOOL_INPUT_SCHEMA_PROPERTY } from 'src/constants/linkedin-company-tool-input-schema-property.constant';
import { LINKEDIN_CONNECTED_ACCOUNT_INPUT_SCHEMA_PROPERTY } from 'src/constants/linkedin-connected-account-input-schema-property.constant';
import { LINKEDIN_SENDER_ACCOUNT_TOOL_INPUT_SCHEMA_PROPERTY } from 'src/constants/linkedin-sender-account-tool-input-schema-property.constant';
import { LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS } from 'src/constants/linkedin-send-message-timeout-seconds.constant';
import {
  LINKEDIN_FOLLOW_COMPANY_ACTION_UNIVERSAL_IDENTIFIER,
  USE_LINKEDIN_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';
import { findLinkedinActionSenderOrThrow } from 'src/logic-functions/utils/find-linkedin-action-sender-or-throw.util';
import { getLinkedinActionCompanyOrThrow } from 'src/logic-functions/utils/get-linkedin-action-company-or-throw.util';
import { getLinkedinSendDeadlineAtMs } from 'src/logic-functions/utils/get-linkedin-send-deadline-at-ms.util';
import { followUnipileUser } from 'src/unipile/utils/follow-unipile-user.util';

type LinkedinFollowCompanyActionInput = {
  connectedAccountId?: unknown;
  senderAccount?: unknown;
  companyProfileUrl?: unknown;
};

export const linkedinFollowCompanyActionHandler = async (
  {
    connectedAccountId,
    senderAccount,
    companyProfileUrl,
  }: LinkedinFollowCompanyActionInput,
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>,
): Promise<{ status: 'followed' | 'alreadyFollowing' }> => {
  const deadlineAtMs = getLinkedinSendDeadlineAtMs();

  const { unipileAccountId } = await findLinkedinActionSenderOrThrow({
    connectedAccountId,
    senderAccount,
    context,
  });

  const company = await getLinkedinActionCompanyOrThrow({
    companyProfileUrl,
    unipileAccountId,
    deadlineAtMs,
  });

  // Following an already followed page fails on Unipile, which would fail re-runs on the same company
  if (company.is_following) {
    return { status: 'alreadyFollowing' };
  }

  await followUnipileUser({ accountId: unipileAccountId, userId: company.id });

  return { status: 'followed' };
};

export default defineLogicFunction({
  universalIdentifier: LINKEDIN_FOLLOW_COMPANY_ACTION_UNIVERSAL_IDENTIFIER,
  name: 'linkedin-follow-company-action',
  requiredPermissionFlagUniversalIdentifiers: [
    USE_LINKEDIN_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER,
  ],
  description:
    'Follows a LinkedIn company page from a connected LinkedIn account.',
  timeoutSeconds: LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS,
  toolTriggerSettings: {
    inputSchema: {
      type: 'object',
      properties: {
        companyProfileUrl: LINKEDIN_COMPANY_TOOL_INPUT_SCHEMA_PROPERTY,
        senderAccount: LINKEDIN_SENDER_ACCOUNT_TOOL_INPUT_SCHEMA_PROPERTY,
      },
      required: ['companyProfileUrl'],
    },
  },
  workflowActionTriggerSettings: {
    label: 'Follow Company',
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
