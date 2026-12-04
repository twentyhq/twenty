import { isNonEmptyString, isString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import {
  type InputJsonSchema,
  jsonSchemaToInputSchema,
  type LogicFunctionExecutionContext,
} from 'twenty-sdk/logic-function';

import { LINKEDIN_DAILY_PROFILE_LOOKUP_LIMIT } from 'src/constants/linkedin-daily-profile-lookup-limit.constant';
import { LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS } from 'src/constants/linkedin-send-message-timeout-seconds.constant';
import { LINKEDIN_SEND_CONNECTION_REQUEST_ACTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { consumeLinkedinProfileLookupOrThrow } from 'src/logic-functions/utils/consume-linkedin-profile-lookup-or-throw.util';
import { findLinkedinActionSender } from 'src/logic-functions/utils/find-linkedin-action-sender.util';
import { getLinkedinActionRecipientIdentifier } from 'src/logic-functions/utils/get-linkedin-action-recipient-identifier.util';
import { createUnipileRelationRequest } from 'src/unipile/utils/create-unipile-relation-request.util';
import { getUnipileUser } from 'src/unipile/utils/get-unipile-user.util';

type LinkedinSendConnectionRequestActionInput = {
  sender?: unknown;
  recipientProfileUrl?: unknown;
  note?: unknown;
};

type LinkedinSendConnectionRequestActionResult = {
  success: boolean;
  invitationId?: string;
  error?: string;
};

const linkedinSendConnectionRequestActionInputSchema: InputJsonSchema = {
  type: 'object',
  properties: {
    sender: {
      type: 'string',
      label: 'Sender',
      description:
        'The connected LinkedIn account to send the request from, by its name or handle. Optional when only one account is available. A workflow can send from a workspace-wide account, or from the personal account of the member who runs it manually.',
    },
    recipientProfileUrl: {
      type: 'string',
      label: 'Recipient LinkedIn profile',
      description:
        'The LinkedIn profile URL of the person to connect with, e.g. https://www.linkedin.com/in/jane-doe, typically the LinkedIn field of a person.',
    },
    note: {
      type: 'string',
      label: 'Note',
      multiline: true,
      description:
        'Optional. A note sent with the request. LinkedIn caps its length, more strictly on free accounts.',
    },
  },
  required: ['recipientProfileUrl'],
  additionalProperties: false,
};

const toErrorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

export const linkedinSendConnectionRequestActionHandler = async (
  {
    sender,
    recipientProfileUrl,
    note,
  }: LinkedinSendConnectionRequestActionInput,
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>,
): Promise<LinkedinSendConnectionRequestActionResult> => {
  const recipientProfileIdentifier =
    getLinkedinActionRecipientIdentifier(recipientProfileUrl);

  if (!isNonEmptyString(recipientProfileIdentifier)) {
    return {
      success: false,
      error: `"${String(recipientProfileUrl ?? '')}" is not a LinkedIn profile URL.`,
    };
  }

  try {
    const actionSender = await findLinkedinActionSender({ sender, context });

    if ('error' in actionSender) {
      return { success: false, error: actionSender.error };
    }

    const { unipileAccountId } = actionSender;

    await consumeLinkedinProfileLookupOrThrow({
      unipileAccountId,
      dailyLimit: LINKEDIN_DAILY_PROFILE_LOOKUP_LIMIT,
    });

    const recipient = await getUnipileUser({
      accountId: unipileAccountId,
      userId: recipientProfileIdentifier,
    });

    const trimmedNote = isString(note) ? note.trim() : undefined;
    const invitationId = await createUnipileRelationRequest({
      accountId: unipileAccountId,
      userId: recipient.id,
      message: isNonEmptyString(trimmedNote) ? trimmedNote : undefined,
    });

    return { success: true, invitationId };
  } catch (error) {
    return { success: false, error: toErrorMessage(error) };
  }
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
    inputSchema: jsonSchemaToInputSchema(
      linkedinSendConnectionRequestActionInputSchema,
    ),
    outputSchema: [
      {
        type: 'object',
        properties: {
          success: { type: 'boolean' },
          invitationId: { type: 'string' },
          error: { type: 'string' },
        },
      },
    ],
  },
  handler: linkedinSendConnectionRequestActionHandler,
});
