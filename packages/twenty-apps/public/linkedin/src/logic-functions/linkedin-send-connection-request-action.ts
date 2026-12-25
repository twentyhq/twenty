import { isNonEmptyString, isString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import { type LogicFunctionExecutionContext } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { LINKEDIN_CONNECTION_REQUEST_NOTE_MAX_LENGTH } from 'src/constants/linkedin-connection-request-note-max-length.constant';
import { LINKEDIN_PROFILE_TOOL_INPUT_SCHEMA_PROPERTY } from 'src/constants/linkedin-profile-tool-input-schema-property.constant';
import { LINKEDIN_CONNECTED_ACCOUNT_INPUT_SCHEMA_PROPERTY } from 'src/constants/linkedin-connected-account-input-schema-property.constant';
import { LINKEDIN_SENDER_ACCOUNT_TOOL_INPUT_SCHEMA_PROPERTY } from 'src/constants/linkedin-sender-account-tool-input-schema-property.constant';
import { LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS } from 'src/constants/linkedin-send-message-timeout-seconds.constant';
import {
  LINKEDIN_SEND_CONNECTION_REQUEST_ACTION_UNIVERSAL_IDENTIFIER,
  USE_LINKEDIN_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';
import { findLinkedinActionSenderOrThrow } from 'src/logic-functions/utils/find-linkedin-action-sender-or-throw.util';
import { getLinkedinActionRecipientOrThrow } from 'src/logic-functions/utils/get-linkedin-action-recipient-or-throw.util';
import { getLinkedinSendDeadlineAtMs } from 'src/logic-functions/utils/get-linkedin-send-deadline-at-ms.util';
import { createUnipileRelationRequest } from 'src/unipile/utils/create-unipile-relation-request.util';

type LinkedinSendConnectionRequestActionInput = {
  connectedAccountId?: unknown;
  senderAccount?: unknown;
  recipientProfileUrl?: unknown;
  note?: unknown;
};

export const linkedinSendConnectionRequestActionHandler = async (
  {
    connectedAccountId,
    senderAccount,
    recipientProfileUrl,
    note,
  }: LinkedinSendConnectionRequestActionInput,
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>,
): Promise<{ invitationId: string }> => {
  const deadlineAtMs = getLinkedinSendDeadlineAtMs();
  const trimmedNote = isString(note) ? note.trim() : undefined;

  if (
    isDefined(trimmedNote) &&
    trimmedNote.length > LINKEDIN_CONNECTION_REQUEST_NOTE_MAX_LENGTH
  ) {
    throw new Error(
      `The note is ${trimmedNote.length} characters long; LinkedIn accepts at most ${LINKEDIN_CONNECTION_REQUEST_NOTE_MAX_LENGTH}.`,
    );
  }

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

  const invitationId = await createUnipileRelationRequest({
    accountId: unipileAccountId,
    userId: providerId,
    message: isNonEmptyString(trimmedNote) ? trimmedNote : undefined,
  });

  return { invitationId };
};

export default defineLogicFunction({
  universalIdentifier:
    LINKEDIN_SEND_CONNECTION_REQUEST_ACTION_UNIVERSAL_IDENTIFIER,
  name: 'linkedin-send-connection-request-action',
  requiredPermissionFlagUniversalIdentifiers: [
    USE_LINKEDIN_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER,
  ],
  description:
    'Sends a LinkedIn connection request, with an optional note, to a profile from a connected LinkedIn account.',
  timeoutSeconds: LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS,
  toolTriggerSettings: {
    inputSchema: {
      type: 'object',
      properties: {
        recipientProfileUrl: LINKEDIN_PROFILE_TOOL_INPUT_SCHEMA_PROPERTY,
        note: {
          type: 'string',
          description: `Optional note sent with the invitation, at most ${LINKEDIN_CONNECTION_REQUEST_NOTE_MAX_LENGTH} characters.`,
        },
        senderAccount: LINKEDIN_SENDER_ACCOUNT_TOOL_INPUT_SCHEMA_PROPERTY,
      },
      required: ['recipientProfileUrl'],
    },
  },
  workflowActionTriggerSettings: {
    label: 'Send Connection Request',
    icon: 'IconBrandLinkedin',
    inputSchema: [
      {
        type: 'object',
        properties: {
          connectedAccountId: LINKEDIN_CONNECTED_ACCOUNT_INPUT_SCHEMA_PROPERTY,
          recipientProfileUrl: {
            type: 'string',
            label: 'Recipient (eg: john-ternus)',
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
