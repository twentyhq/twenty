import { defineLogicFunction } from 'twenty-sdk/define';
import {
  type InputJsonSchema,
  jsonSchemaToInputSchema,
  type LogicFunctionExecutionContext,
} from 'twenty-sdk/logic-function';

import { LINKEDIN_ACTION_INPUT_PROPERTIES } from 'src/constants/linkedin-action-input-properties.constant';
import { LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS } from 'src/constants/linkedin-send-message-timeout-seconds.constant';
import { LINKEDIN_WITHDRAW_CONNECTION_REQUEST_ACTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { runLinkedinProfileAction } from 'src/logic-functions/utils/run-linkedin-profile-action.util';
import { cancelUnipileRelationRequest } from 'src/unipile/utils/cancel-unipile-relation-request.util';

type LinkedinWithdrawConnectionRequestActionInput = {
  sender?: unknown;
  recipientProfileUrl?: unknown;
};

const linkedinWithdrawConnectionRequestActionInputSchema: InputJsonSchema = {
  type: 'object',
  properties: {
    ...LINKEDIN_ACTION_INPUT_PROPERTIES,
  },
  required: ['recipientProfileUrl'],
  additionalProperties: false,
};

export const linkedinWithdrawConnectionRequestActionHandler = (
  { sender, recipientProfileUrl }: LinkedinWithdrawConnectionRequestActionInput,
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>,
) =>
  runLinkedinProfileAction({
    sender,
    recipientProfileUrl,
    context,
    action: async ({ unipileAccountId, profile }) => {
      const relationRequest = profile.specifics?.relation_request;

      if (relationRequest?.type !== 'sent') {
        return { withdrawn: false };
      }

      await cancelUnipileRelationRequest({
        accountId: unipileAccountId,
        requestId: relationRequest.id,
      });

      return { withdrawn: true };
    },
  });

export default defineLogicFunction({
  universalIdentifier:
    LINKEDIN_WITHDRAW_CONNECTION_REQUEST_ACTION_UNIVERSAL_IDENTIFIER,
  name: 'linkedin-withdraw-connection-request-action',
  description:
    'Withdraws the pending connection request sent to a LinkedIn profile, typically after a delay without acceptance. Does nothing when no request is pending.',
  timeoutSeconds: LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS,
  workflowActionTriggerSettings: {
    label: 'Withdraw LinkedIn Connection Request',
    icon: 'IconBrandLinkedin',
    inputSchema: jsonSchemaToInputSchema(
      linkedinWithdrawConnectionRequestActionInputSchema,
    ),
    outputSchema: [
      {
        type: 'object',
        properties: {
          success: { type: 'boolean' },
          error: { type: 'string' },
          withdrawn: { type: 'boolean' },
        },
      },
    ],
  },
  handler: linkedinWithdrawConnectionRequestActionHandler,
});
