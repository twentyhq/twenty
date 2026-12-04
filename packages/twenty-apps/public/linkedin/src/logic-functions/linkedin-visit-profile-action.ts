import { defineLogicFunction } from 'twenty-sdk/define';
import {
  type InputJsonSchema,
  jsonSchemaToInputSchema,
  type LogicFunctionExecutionContext,
} from 'twenty-sdk/logic-function';
import { isNonEmptyString } from '@sniptt/guards';
import { LINKEDIN_ACTION_INPUT_PROPERTIES } from 'src/constants/linkedin-action-input-properties.constant';
import { LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS } from 'src/constants/linkedin-send-message-timeout-seconds.constant';
import { LINKEDIN_VISIT_PROFILE_ACTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { runLinkedinProfileAction } from 'src/logic-functions/utils/run-linkedin-profile-action.util';
import { visitUnipileUserProfile } from 'src/unipile/utils/visit-unipile-user-profile.util';

type LinkedinVisitProfileActionInput = {
  sender?: unknown;
  recipientProfileUrl?: unknown;
};

const linkedinVisitProfileActionInputSchema: InputJsonSchema = {
  type: 'object',
  properties: {
    ...LINKEDIN_ACTION_INPUT_PROPERTIES,
  },
  required: ['recipientProfileUrl'],
  additionalProperties: false,
};

export const linkedinVisitProfileActionHandler = (
  { sender, recipientProfileUrl }: LinkedinVisitProfileActionInput,
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>,
) =>
  runLinkedinProfileAction({
    sender,
    recipientProfileUrl,
    context,
    action: async ({ unipileAccountId, profile }) => {
      const notifyVisitToken = profile.specifics?.notify_visit_token;

      if (!isNonEmptyString(notifyVisitToken)) {
        throw new Error(
          `LinkedIn does not allow notifying a visit to ${profile.display_name}`,
        );
      }

      await visitUnipileUserProfile({
        accountId: unipileAccountId,
        notifyVisitToken,
      });

      return {};
    },
  });

export default defineLogicFunction({
  universalIdentifier: LINKEDIN_VISIT_PROFILE_ACTION_UNIVERSAL_IDENTIFIER,
  name: 'linkedin-visit-profile-action',
  description:
    'Visits a LinkedIn profile so the person sees the sender among the people who viewed their profile.',
  timeoutSeconds: LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS,
  workflowActionTriggerSettings: {
    label: 'Visit LinkedIn Profile',
    icon: 'IconBrandLinkedin',
    inputSchema: jsonSchemaToInputSchema(linkedinVisitProfileActionInputSchema),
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
  handler: linkedinVisitProfileActionHandler,
});
