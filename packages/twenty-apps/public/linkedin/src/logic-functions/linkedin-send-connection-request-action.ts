import { isNonEmptyString, isString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import {
  type InputJsonSchema,
  jsonSchemaToInputSchema,
  type LogicFunctionExecutionContext,
} from 'twenty-sdk/logic-function';

import { LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS } from 'src/constants/linkedin-send-message-timeout-seconds.constant';
import { LINKEDIN_SEND_CONNECTION_REQUEST_ACTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { runLinkedinProfileAction } from 'src/logic-functions/utils/run-linkedin-profile-action.util';
import { createUnipileRelationRequest } from 'src/unipile/utils/create-unipile-relation-request.util';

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

export const linkedinSendConnectionRequestActionHandler = (
  {
    sender,
    recipientProfileUrl,
    note,
  }: LinkedinSendConnectionRequestActionInput,
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>,
): Promise<LinkedinSendConnectionRequestActionResult> =>
  runLinkedinProfileAction({
    sender,
    recipientProfileUrl,
    context,
    action: async ({ unipileAccountId, profile }) => {
      const trimmedNote = isString(note) ? note.trim() : undefined;
      const invitationId = await createUnipileRelationRequest({
        accountId: unipileAccountId,
        userId: profile.id,
        message: isNonEmptyString(trimmedNote) ? trimmedNote : undefined,
      });

      return { invitationId };
    },
  });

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
