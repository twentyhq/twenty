import { defineLogicFunction } from 'twenty-sdk/define';
import {
  type InputJsonSchema,
  jsonSchemaToInputSchema,
  type LogicFunctionExecutionContext,
} from 'twenty-sdk/logic-function';

import { LINKEDIN_ACTION_INPUT_PROPERTIES } from 'src/constants/linkedin-action-input-properties.constant';
import { LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS } from 'src/constants/linkedin-send-message-timeout-seconds.constant';
import { LINKEDIN_FOLLOW_PROFILE_ACTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { runLinkedinProfileAction } from 'src/logic-functions/utils/run-linkedin-profile-action.util';
import { followUnipileUser } from 'src/unipile/utils/follow-unipile-user.util';

type LinkedinFollowProfileActionInput = {
  sender?: unknown;
  recipientProfileUrl?: unknown;
};

const linkedinFollowProfileActionInputSchema: InputJsonSchema = {
  type: 'object',
  properties: {
    ...LINKEDIN_ACTION_INPUT_PROPERTIES,
  },
  required: ['recipientProfileUrl'],
  additionalProperties: false,
};

export const linkedinFollowProfileActionHandler = (
  { sender, recipientProfileUrl }: LinkedinFollowProfileActionInput,
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>,
) =>
  runLinkedinProfileAction({
    sender,
    recipientProfileUrl,
    context,
    action: async ({ unipileAccountId, profile }) => {
      await followUnipileUser({
        accountId: unipileAccountId,
        userId: profile.id,
      });

      return {};
    },
  });

export default defineLogicFunction({
  universalIdentifier: LINKEDIN_FOLLOW_PROFILE_ACTION_UNIVERSAL_IDENTIFIER,
  name: 'linkedin-follow-profile-action',
  description:
    'Follows a LinkedIn profile from a connected LinkedIn account, without sending a connection request.',
  timeoutSeconds: LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS,
  workflowActionTriggerSettings: {
    label: 'Follow LinkedIn Profile',
    icon: 'IconBrandLinkedin',
    inputSchema: jsonSchemaToInputSchema(
      linkedinFollowProfileActionInputSchema,
    ),
    outputSchema: [
      {
        type: 'object',
        properties: {
          success: { type: 'boolean' },
          error: { type: 'string' },
        },
      },
    ],
  },
  handler: linkedinFollowProfileActionHandler,
});
