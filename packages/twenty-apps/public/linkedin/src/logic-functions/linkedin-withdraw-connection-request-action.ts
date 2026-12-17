import { defineLogicFunction } from 'twenty-sdk/define';
import { type LogicFunctionExecutionContext } from 'twenty-sdk/logic-function';

import { LINKEDIN_PROFILE_TOOL_INPUT_SCHEMA_PROPERTY } from 'src/constants/linkedin-profile-tool-input-schema-property.constant';
import { LINKEDIN_CONNECTED_ACCOUNT_INPUT_SCHEMA_PROPERTY } from 'src/constants/linkedin-connected-account-input-schema-property.constant';
import { LINKEDIN_SENDER_ACCOUNT_TOOL_INPUT_SCHEMA_PROPERTY } from 'src/constants/linkedin-sender-account-tool-input-schema-property.constant';
import { LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS } from 'src/constants/linkedin-send-message-timeout-seconds.constant';
import {
  LINKEDIN_WITHDRAW_CONNECTION_REQUEST_ACTION_UNIVERSAL_IDENTIFIER,
  USE_LINKEDIN_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';
import { findLinkedinActionSenderOrThrow } from 'src/logic-functions/utils/find-linkedin-action-sender-or-throw.util';
import { getLinkedinActionProfileOrThrow } from 'src/logic-functions/utils/get-linkedin-action-profile-or-throw.util';
import { getLinkedinProfileSpecifics } from 'src/logic-functions/utils/get-linkedin-profile-specifics.util';
import { getLinkedinSendDeadlineAtMs } from 'src/logic-functions/utils/get-linkedin-send-deadline-at-ms.util';
import { cancelUnipileRelationRequest } from 'src/unipile/utils/cancel-unipile-relation-request.util';

type LinkedinWithdrawConnectionRequestActionInput = {
  connectedAccountId?: unknown;
  senderAccount?: unknown;
  recipientProfileUrl?: unknown;
};

export const linkedinWithdrawConnectionRequestActionHandler = async (
  {
    connectedAccountId,
    senderAccount,
    recipientProfileUrl,
  }: LinkedinWithdrawConnectionRequestActionInput,
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>,
): Promise<{ status: 'withdrawn' | 'noPendingRequest' }> => {
  const deadlineAtMs = getLinkedinSendDeadlineAtMs();

  const { unipileAccountId } = await findLinkedinActionSenderOrThrow({
    connectedAccountId,
    senderAccount,
    context,
  });

  const profile = await getLinkedinActionProfileOrThrow({
    recipientProfileUrl,
    unipileAccountId,
    deadlineAtMs,
  });
  const { relation_request: relationRequest } =
    getLinkedinProfileSpecifics(profile);

  if (relationRequest?.type !== 'sent') {
    return { status: 'noPendingRequest' };
  }

  await cancelUnipileRelationRequest({
    accountId: unipileAccountId,
    requestId: relationRequest.id,
  });

  return { status: 'withdrawn' };
};

export default defineLogicFunction({
  universalIdentifier:
    LINKEDIN_WITHDRAW_CONNECTION_REQUEST_ACTION_UNIVERSAL_IDENTIFIER,
  name: 'linkedin-withdraw-connection-request-action',
  requiredPermissionFlagUniversalIdentifiers: [
    USE_LINKEDIN_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER,
  ],
  description:
    'Withdraws the pending LinkedIn connection request a connected LinkedIn account sent to a profile.',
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
    label: 'Withdraw Connection Request',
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
      { type: 'object', properties: { status: { type: 'string' } } },
    ],
  },
  handler: linkedinWithdrawConnectionRequestActionHandler,
});
