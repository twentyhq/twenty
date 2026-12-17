import { defineLogicFunction } from 'twenty-sdk/define';
import { type LogicFunctionExecutionContext } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { LINKEDIN_PROFILE_TOOL_INPUT_SCHEMA_PROPERTY } from 'src/constants/linkedin-profile-tool-input-schema-property.constant';
import { LINKEDIN_CONNECTED_ACCOUNT_INPUT_SCHEMA_PROPERTY } from 'src/constants/linkedin-connected-account-input-schema-property.constant';
import { LINKEDIN_SENDER_ACCOUNT_TOOL_INPUT_SCHEMA_PROPERTY } from 'src/constants/linkedin-sender-account-tool-input-schema-property.constant';
import { LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS } from 'src/constants/linkedin-send-message-timeout-seconds.constant';
import {
  LINKEDIN_ENRICH_PERSON_ACTION_UNIVERSAL_IDENTIFIER,
  USE_LINKEDIN_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';
import { findLinkedinActionSenderOrThrow } from 'src/logic-functions/utils/find-linkedin-action-sender-or-throw.util';
import { getLinkedinActionProfileOrThrow } from 'src/logic-functions/utils/get-linkedin-action-profile-or-throw.util';
import { getLinkedinProfileSpecifics } from 'src/logic-functions/utils/get-linkedin-profile-specifics.util';
import { getLinkedinSendDeadlineAtMs } from 'src/logic-functions/utils/get-linkedin-send-deadline-at-ms.util';

type LinkedinEnrichPersonActionInput = {
  connectedAccountId?: unknown;
  senderAccount?: unknown;
  recipientProfileUrl?: unknown;
};

export const linkedinEnrichPersonActionHandler = async (
  {
    connectedAccountId,
    senderAccount,
    recipientProfileUrl,
  }: LinkedinEnrichPersonActionInput,
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>,
) => {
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
    sections: ['linkedin_experience_preview'],
  });
  const specifics = getLinkedinProfileSpecifics(profile);
  const currentPosition = specifics.experience?.find(
    ({ ended_on }) => !isDefined(ended_on),
  );

  return {
    providerId: profile.id,
    publicIdentifier: profile.public_identifier ?? null,
    profileUrl: profile.profile_url ?? null,
    firstName: profile.first_name ?? null,
    lastName: profile.last_name ?? null,
    headline: profile.description ?? null,
    location: profile.location ?? null,
    pictureUrl:
      profile.public_picture_url_large ?? profile.public_picture_url ?? null,
    industry: specifics.industry ?? null,
    jobTitle: currentPosition?.job_title ?? null,
    companyName: currentPosition?.company.name ?? null,
    companyProfileUrl: currentPosition?.company.profile_url ?? null,
    networkDistance: specifics.network_distance ?? null,
    isFollowing: profile.is_following ?? null,
    followersCount: profile.followers_count ?? null,
    connectionsCount: profile.relations_count ?? null,
    isPremium: specifics.is_premium ?? profile.is_premium ?? null,
    isOpenToWork: specifics.is_open_to_work ?? null,
    isHiring: specifics.is_hiring ?? null,
    emails: profile.emails ?? [],
    phoneNumbers: profile.phone_numbers ?? [],
    websites: profile.websites ?? [],
  };
};

export default defineLogicFunction({
  universalIdentifier: LINKEDIN_ENRICH_PERSON_ACTION_UNIVERSAL_IDENTIFIER,
  name: 'linkedin-enrich-person-action',
  requiredPermissionFlagUniversalIdentifiers: [
    USE_LINKEDIN_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER,
  ],
  description:
    'Reads a LinkedIn profile from a connected LinkedIn account: name, headline, location, current job and company, and contact details shared with first-degree connections.',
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
    label: 'Enrich Person from LinkedIn',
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
          providerId: { type: 'string' },
          publicIdentifier: { type: 'string' },
          profileUrl: { type: 'string' },
          firstName: { type: 'string' },
          lastName: { type: 'string' },
          headline: { type: 'string' },
          location: { type: 'string' },
          pictureUrl: { type: 'string' },
          industry: { type: 'string' },
          jobTitle: { type: 'string' },
          companyName: { type: 'string' },
          companyProfileUrl: { type: 'string' },
          networkDistance: { type: 'string' },
          isFollowing: { type: 'boolean' },
          followersCount: { type: 'number' },
          connectionsCount: { type: 'number' },
          isPremium: { type: 'boolean' },
          isOpenToWork: { type: 'boolean' },
          isHiring: { type: 'boolean' },
          emails: { type: 'array', items: { type: 'string' } },
          phoneNumbers: { type: 'array', items: { type: 'string' } },
          websites: { type: 'array', items: { type: 'string' } },
        },
      },
    ],
  },
  handler: linkedinEnrichPersonActionHandler,
});
