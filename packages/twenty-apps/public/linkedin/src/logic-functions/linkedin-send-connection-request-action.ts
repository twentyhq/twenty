import { isNonEmptyString, isString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import { type LogicFunctionExecutionContext } from 'twenty-sdk/logic-function';

import { LINKEDIN_DAILY_PROFILE_LOOKUP_LIMIT } from 'src/constants/linkedin-daily-profile-lookup-limit.constant';
import { LINKEDIN_CONNECTED_ACCOUNT_INPUT_SCHEMA_PROPERTY } from 'src/constants/linkedin-connected-account-input-schema-property.constant';
import { LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS } from 'src/constants/linkedin-send-message-timeout-seconds.constant';
import { LINKEDIN_WORKFLOW_ACTION_DEADLINE_MARGIN_MILLISECONDS } from 'src/constants/linkedin-workflow-action-deadline-margin-milliseconds.constant';
import { LINKEDIN_SEND_CONNECTION_REQUEST_ACTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { consumeLinkedinProfileLookupOrThrow } from 'src/logic-functions/utils/consume-linkedin-profile-lookup-or-throw.util';
import { findLinkedinActionSenderOrThrow } from 'src/logic-functions/utils/find-linkedin-action-sender-or-throw.util';
import { getLinkedinActionRecipientIdentifier } from 'src/logic-functions/utils/get-linkedin-action-recipient-identifier.util';
import { createUnipileRelationRequest } from 'src/unipile/utils/create-unipile-relation-request.util';
import { getUnipileUser } from 'src/unipile/utils/get-unipile-user.util';

type LinkedinSendConnectionRequestActionInput = {
  connectedAccountId?: unknown;
  recipientProfileUrl?: unknown;
  note?: unknown;
};

export const linkedinSendConnectionRequestActionHandler = async (
  {
    connectedAccountId,
    recipientProfileUrl,
    note,
  }: LinkedinSendConnectionRequestActionInput,
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>,
): Promise<{ invitationId: string }> => {
  const deadlineAtMs =
    Date.now() +
    LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS * 1000 -
    LINKEDIN_WORKFLOW_ACTION_DEADLINE_MARGIN_MILLISECONDS;

  const recipientProfileIdentifier =
    getLinkedinActionRecipientIdentifier(recipientProfileUrl);

  if (!isNonEmptyString(recipientProfileIdentifier)) {
    throw new Error(
      `"${String(recipientProfileUrl ?? '')}" is not a LinkedIn profile URL.`,
    );
  }

  const { unipileAccountId } = await findLinkedinActionSenderOrThrow({
    connectedAccountId,
    context,
  });

  await consumeLinkedinProfileLookupOrThrow({
    unipileAccountId,
    dailyLimit: LINKEDIN_DAILY_PROFILE_LOOKUP_LIMIT,
  });

  const recipient = await getUnipileUser({
    accountId: unipileAccountId,
    userId: recipientProfileIdentifier,
    deadlineAtMs,
  });

  const trimmedNote = isString(note) ? note.trim() : undefined;
  const invitationId = await createUnipileRelationRequest({
    accountId: unipileAccountId,
    userId: recipient.id,
    message: isNonEmptyString(trimmedNote) ? trimmedNote : undefined,
  });

  return { invitationId };
};

export default defineLogicFunction({
  universalIdentifier:
    LINKEDIN_SEND_CONNECTION_REQUEST_ACTION_UNIVERSAL_IDENTIFIER,
  name: 'linkedin-send-connection-request-action',
  description:
    'Sends a LinkedIn connection request, with an optional note, to a profile from a connected LinkedIn account.',
  timeoutSeconds: LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS,
  workflowActionTriggerSettings: {
    label: 'Send LinkedIn Connection Request',
    icon: 'IconBrandLinkedin',
    inputSchema: [
      {
        type: 'object',
        properties: {
          connectedAccountId: LINKEDIN_CONNECTED_ACCOUNT_INPUT_SCHEMA_PROPERTY,
          recipientProfileUrl: {
            type: 'string',
            label: 'Recipient LinkedIn profile',
          },
          note: { type: 'string', label: 'Note', multiline: true },
        },
      },
    ],
    outputSchema: [
      {
        type: 'object',
        properties: {
          invitationId: { type: 'string' },
        },
      },
    ],
  },
  handler: linkedinSendConnectionRequestActionHandler,
});
