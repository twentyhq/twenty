import { isNonEmptyString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import {
  kv,
  type LogicFunctionExecutionContext,
} from 'twenty-sdk/logic-function';

import { LINKEDIN_PROFILE_TOOL_INPUT_SCHEMA_PROPERTY } from 'src/constants/linkedin-profile-tool-input-schema-property.constant';
import { LINKEDIN_CONNECTED_ACCOUNT_INPUT_SCHEMA_PROPERTY } from 'src/constants/linkedin-connected-account-input-schema-property.constant';
import { LINKEDIN_SENDER_ACCOUNT_TOOL_INPUT_SCHEMA_PROPERTY } from 'src/constants/linkedin-sender-account-tool-input-schema-property.constant';
import { LINKEDIN_DAILY_PROFILE_LOOKUP_LIMIT } from 'src/constants/linkedin-daily-profile-lookup-limit.constant';
import { LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS } from 'src/constants/linkedin-send-message-timeout-seconds.constant';
import {
  LINKEDIN_VISIT_PROFILE_ACTION_UNIVERSAL_IDENTIFIER,
  USE_LINKEDIN_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';
import { consumeLinkedinProfileLookupOrThrow } from 'src/logic-functions/utils/consume-linkedin-profile-lookup-or-throw.util';
import { findLinkedinActionSenderOrThrow } from 'src/logic-functions/utils/find-linkedin-action-sender-or-throw.util';
import { getLinkedinActionRecipientIdentifierOrThrow } from 'src/logic-functions/utils/get-linkedin-action-recipient-identifier-or-throw.util';
import { getLinkedinProviderIdKey } from 'src/logic-functions/utils/get-linkedin-provider-id-key.util';
import { getLinkedinSendDeadlineAtMs } from 'src/logic-functions/utils/get-linkedin-send-deadline-at-ms.util';
import { getUnipileUserVisit } from 'src/unipile/utils/get-unipile-user-visit.util';
import { visitUnipileUserProfile } from 'src/unipile/utils/visit-unipile-user-profile.util';

type LinkedinVisitProfileActionInput = {
  connectedAccountId?: unknown;
  senderAccount?: unknown;
  recipientProfileUrl?: unknown;
};

export const linkedinVisitProfileActionHandler = async (
  {
    connectedAccountId,
    senderAccount,
    recipientProfileUrl,
  }: LinkedinVisitProfileActionInput,
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>,
): Promise<{ visited: true }> => {
  const deadlineAtMs = getLinkedinSendDeadlineAtMs();

  const { unipileAccountId } = await findLinkedinActionSenderOrThrow({
    connectedAccountId,
    senderAccount,
    context,
  });

  const profileIdentifier =
    getLinkedinActionRecipientIdentifierOrThrow(recipientProfileUrl);

  // The visit token comes with a fresh profile view, so the cached provider id cannot replace it
  await consumeLinkedinProfileLookupOrThrow({
    unipileAccountId,
    dailyLimit: LINKEDIN_DAILY_PROFILE_LOOKUP_LIMIT,
  });

  const { providerId, notifyVisitToken } = await getUnipileUserVisit({
    accountId: unipileAccountId,
    userId: profileIdentifier,
    deadlineAtMs,
  });

  await kv.set(getLinkedinProviderIdKey(profileIdentifier), providerId);

  if (!isNonEmptyString(notifyVisitToken)) {
    throw new Error(
      'LinkedIn does not allow reporting a visit to this profile.',
    );
  }

  await visitUnipileUserProfile({
    accountId: unipileAccountId,
    notifyVisitToken,
  });

  return { visited: true };
};

export default defineLogicFunction({
  universalIdentifier: LINKEDIN_VISIT_PROFILE_ACTION_UNIVERSAL_IDENTIFIER,
  name: 'linkedin-visit-profile-action',
  requiredPermissionFlagUniversalIdentifiers: [
    USE_LINKEDIN_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER,
  ],
  description:
    'Visits a LinkedIn profile from a connected LinkedIn account, so the visit shows in its "Who viewed your profile".',
  timeoutSeconds: LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS,
  toolTriggerSettings: {
    inputSchema: {
      type: 'object',
      properties: {
        recipientProfileUrl: LINKEDIN_PROFILE_TOOL_INPUT_SCHEMA_PROPERTY,
        senderAccount: LINKEDIN_SENDER_ACCOUNT_TOOL_INPUT_SCHEMA_PROPERTY,
      },
      required: ['recipientProfileUrl'],
    },
  },
  workflowActionTriggerSettings: {
    label: 'Visit Profile',
    icon: 'IconBrandLinkedin',
    inputSchema: [
      {
        type: 'object',
        properties: {
          connectedAccountId: LINKEDIN_CONNECTED_ACCOUNT_INPUT_SCHEMA_PROPERTY,
          recipientProfileUrl: {
            type: 'string',
            label: 'Profile (eg: john-ternus)',
          },
        },
      },
    ],
    outputSchema: [
      {
        type: 'object',
        properties: {
          visited: { type: 'boolean' },
        },
      },
    ],
  },
  handler: linkedinVisitProfileActionHandler,
});
