import { defineLogicFunction } from 'twenty-sdk/define';
import { type LogicFunctionExecutionContext } from 'twenty-sdk/logic-function';

import { LINKEDIN_PROFILE_TOOL_INPUT_SCHEMA_PROPERTY } from 'src/constants/linkedin-profile-tool-input-schema-property.constant';
import { LINKEDIN_CONNECTED_ACCOUNT_INPUT_SCHEMA_PROPERTY } from 'src/constants/linkedin-connected-account-input-schema-property.constant';
import { LINKEDIN_SENDER_ACCOUNT_TOOL_INPUT_SCHEMA_PROPERTY } from 'src/constants/linkedin-sender-account-tool-input-schema-property.constant';
import { LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS } from 'src/constants/linkedin-send-message-timeout-seconds.constant';
import {
  LINKEDIN_FOLLOW_PERSON_ACTION_UNIVERSAL_IDENTIFIER,
  USE_LINKEDIN_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';
import { findLinkedinActionSenderOrThrow } from 'src/logic-functions/utils/find-linkedin-action-sender-or-throw.util';
import { getLinkedinActionRecipientOrThrow } from 'src/logic-functions/utils/get-linkedin-action-recipient-or-throw.util';
import { isUnipileFollowStateError } from 'src/logic-functions/utils/is-unipile-follow-state-error.util';
import { getLinkedinSendDeadlineAtMs } from 'src/logic-functions/utils/get-linkedin-send-deadline-at-ms.util';
import { followUnipileUser } from 'src/unipile/utils/follow-unipile-user.util';
import { getUnipileUserFollowState } from 'src/unipile/utils/get-unipile-user-follow-state.util';

type LinkedinFollowPersonActionInput = {
  connectedAccountId?: unknown;
  senderAccount?: unknown;
  recipientProfileUrl?: unknown;
};

export const linkedinFollowPersonActionHandler = async (
  {
    connectedAccountId,
    senderAccount,
    recipientProfileUrl,
  }: LinkedinFollowPersonActionInput,
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>,
): Promise<{ status: 'followed' | 'requested' | 'alreadyFollowing' }> => {
  const deadlineAtMs = getLinkedinSendDeadlineAtMs();

  const { unipileAccountId } = await findLinkedinActionSenderOrThrow({
    connectedAccountId,
    senderAccount,
    context,
  });

  const { providerId } = await getLinkedinActionRecipientOrThrow({
    recipientProfileUrl,
    unipileAccountId,
    deadlineAtMs,
  });

  try {
    const status = await followUnipileUser({
      accountId: unipileAccountId,
      userId: providerId,
    });

    return { status };
  } catch (error) {
    // Unipile rejects following an already followed user: confirm it from the following list so re-runs succeed
    if (
      isUnipileFollowStateError(error) &&
      (await getUnipileUserFollowState({
        accountId: unipileAccountId,
        userId: providerId,
        deadlineAtMs,
      })) === 'followed'
    ) {
      return { status: 'alreadyFollowing' };
    }

    throw error;
  }
};

export default defineLogicFunction({
  universalIdentifier: LINKEDIN_FOLLOW_PERSON_ACTION_UNIVERSAL_IDENTIFIER,
  name: 'linkedin-follow-person-action',
  requiredPermissionFlagUniversalIdentifiers: [
    USE_LINKEDIN_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER,
  ],
  description: 'Follows a LinkedIn profile from a connected LinkedIn account.',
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
    label: 'Follow Person',
    icon: 'IconBrandLinkedin',
    inputSchema: [
      {
        type: 'object',
        properties: {
          connectedAccountId: LINKEDIN_CONNECTED_ACCOUNT_INPUT_SCHEMA_PROPERTY,
          recipientProfileUrl: {
            type: 'string',
            label: 'Person (eg: john-ternus)',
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
  handler: linkedinFollowPersonActionHandler,
});
