import { defineLogicFunction } from 'twenty-sdk/define';
import {
  type InputJsonSchema,
  jsonSchemaToInputSchema,
  type LogicFunctionExecutionContext,
} from 'twenty-sdk/logic-function';

import { LINKEDIN_ACTION_INPUT_PROPERTIES } from 'src/constants/linkedin-action-input-properties.constant';
import { LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS } from 'src/constants/linkedin-send-message-timeout-seconds.constant';
import { LINKEDIN_GET_PROFILE_ACTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { runLinkedinProfileAction } from 'src/logic-functions/utils/run-linkedin-profile-action.util';
import { type UnipileLinkedinProfile } from 'src/unipile/types/unipile-linkedin-profile.type';

type LinkedinGetProfileActionInput = {
  sender?: unknown;
  recipientProfileUrl?: unknown;
};

const linkedinGetProfileActionInputSchema: InputJsonSchema = {
  type: 'object',
  properties: {
    ...LINKEDIN_ACTION_INPUT_PROPERTIES,
  },
  required: ['recipientProfileUrl'],
  additionalProperties: false,
};

const toLinkedinProfileOutput = (profile: UnipileLinkedinProfile) => ({
  providerId: profile.id,
  publicIdentifier: profile.public_identifier,
  displayName: profile.display_name,
  firstName: profile.first_name,
  lastName: profile.last_name,
  headline: profile.description,
  profileUrl: profile.profile_url,
  networkDistance: profile.specifics?.network_distance,
  isConnected: profile.specifics?.network_distance === 'FIRST_DEGREE',
  hasPendingConnectionRequest:
    profile.specifics?.relation_request?.type === 'sent',
  canSendInmail: profile.specifics?.can_send_inmail ?? false,
  isPremium: profile.specifics?.is_premium ?? false,
  isOpenProfile: profile.specifics?.is_open_profile ?? false,
});

export const linkedinGetProfileActionHandler = (
  { sender, recipientProfileUrl }: LinkedinGetProfileActionInput,
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>,
) =>
  runLinkedinProfileAction({
    sender,
    recipientProfileUrl,
    context,
    action: async ({ profile }) => toLinkedinProfileOutput(profile),
  });

export default defineLogicFunction({
  universalIdentifier: LINKEDIN_GET_PROFILE_ACTION_UNIVERSAL_IDENTIFIER,
  name: 'linkedin-get-profile-action',
  description:
    'Reads a LinkedIn profile: name, headline, connection degree and whether a connection request is pending. Use it to branch a workflow on whether the person is already a connection.',
  timeoutSeconds: LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS,
  workflowActionTriggerSettings: {
    label: 'Get LinkedIn Profile',
    icon: 'IconBrandLinkedin',
    inputSchema: jsonSchemaToInputSchema(linkedinGetProfileActionInputSchema),
    outputSchema: [
      {
        type: 'object',
        properties: {
          success: { type: 'boolean' },
          error: { type: 'string' },
          providerId: { type: 'string' },
          publicIdentifier: { type: 'string' },
          displayName: { type: 'string' },
          firstName: { type: 'string' },
          lastName: { type: 'string' },
          headline: { type: 'string' },
          profileUrl: { type: 'string' },
          networkDistance: { type: 'string' },
          isConnected: { type: 'boolean' },
          hasPendingConnectionRequest: { type: 'boolean' },
          canSendInmail: { type: 'boolean' },
          isPremium: { type: 'boolean' },
          isOpenProfile: { type: 'boolean' },
        },
      },
    ],
  },
  handler: linkedinGetProfileActionHandler,
});
