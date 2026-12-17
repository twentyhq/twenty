import { defineLogicFunction } from 'twenty-sdk/define';
import { type LogicFunctionExecutionContext } from 'twenty-sdk/logic-function';

import { LINKEDIN_COMPANY_TOOL_INPUT_SCHEMA_PROPERTY } from 'src/constants/linkedin-company-tool-input-schema-property.constant';
import { LINKEDIN_CONNECTED_ACCOUNT_INPUT_SCHEMA_PROPERTY } from 'src/constants/linkedin-connected-account-input-schema-property.constant';
import { LINKEDIN_SENDER_ACCOUNT_TOOL_INPUT_SCHEMA_PROPERTY } from 'src/constants/linkedin-sender-account-tool-input-schema-property.constant';
import { LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS } from 'src/constants/linkedin-send-message-timeout-seconds.constant';
import {
  LINKEDIN_ENRICH_COMPANY_ACTION_UNIVERSAL_IDENTIFIER,
  USE_LINKEDIN_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';
import { findLinkedinActionSenderOrThrow } from 'src/logic-functions/utils/find-linkedin-action-sender-or-throw.util';
import { getLinkedinActionCompanyOrThrow } from 'src/logic-functions/utils/get-linkedin-action-company-or-throw.util';
import { getLinkedinSendDeadlineAtMs } from 'src/logic-functions/utils/get-linkedin-send-deadline-at-ms.util';

type LinkedinEnrichCompanyActionInput = {
  connectedAccountId?: unknown;
  senderAccount?: unknown;
  companyProfileUrl?: unknown;
};

export const linkedinEnrichCompanyActionHandler = async (
  {
    connectedAccountId,
    senderAccount,
    companyProfileUrl,
  }: LinkedinEnrichCompanyActionInput,
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>,
) => {
  const deadlineAtMs = getLinkedinSendDeadlineAtMs();

  const { unipileAccountId } = await findLinkedinActionSenderOrThrow({
    connectedAccountId,
    senderAccount,
    context,
  });

  const company = await getLinkedinActionCompanyOrThrow({
    companyProfileUrl,
    unipileAccountId,
    deadlineAtMs,
  });
  const headquarter =
    company.locations.find(({ is_headquarter }) => is_headquarter) ??
    company.locations[0];

  return {
    companyId: company.id,
    name: company.name,
    publicIdentifier: company.public_identifier ?? null,
    profileUrl: company.profile_url ?? null,
    pictureUrl: company.public_picture_url ?? null,
    tagline: company.tagline ?? null,
    description: company.description ?? null,
    website: company.website ?? null,
    phone: company.phone ?? null,
    industry: company.industry.join(', ') || null,
    employeesCount: company.insights.headcount ?? null,
    foundedYear: company.establishment_year ?? null,
    followersCount: company.followers_count ?? null,
    isFollowing: company.is_following ?? null,
    city: headquarter?.city ?? null,
    postalCode: headquarter?.postal_code ?? null,
    street: headquarter?.street ?? null,
    countryCode: headquarter?.country_code ?? null,
  };
};

export default defineLogicFunction({
  universalIdentifier: LINKEDIN_ENRICH_COMPANY_ACTION_UNIVERSAL_IDENTIFIER,
  name: 'linkedin-enrich-company-action',
  requiredPermissionFlagUniversalIdentifiers: [
    USE_LINKEDIN_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER,
  ],
  description:
    'Reads a LinkedIn company page from a connected LinkedIn account: description, website, industry, headcount and headquarters.',
  timeoutSeconds: LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS,
  toolTriggerSettings: {
    inputSchema: {
      type: 'object',
      properties: {
        companyProfileUrl: LINKEDIN_COMPANY_TOOL_INPUT_SCHEMA_PROPERTY,
        senderAccount: LINKEDIN_SENDER_ACCOUNT_TOOL_INPUT_SCHEMA_PROPERTY,
      },
      required: ['companyProfileUrl'],
    },
  },
  workflowActionTriggerSettings: {
    label: 'Enrich Company from LinkedIn',
    icon: 'IconBrandLinkedin',
    inputSchema: [
      {
        type: 'object',
        properties: {
          connectedAccountId: LINKEDIN_CONNECTED_ACCOUNT_INPUT_SCHEMA_PROPERTY,
          companyProfileUrl: {
            type: 'string',
            label: 'Company (eg: twentyhq)',
          },
        },
      },
    ],
    outputSchema: [
      {
        type: 'object',
        properties: {
          companyId: { type: 'string' },
          name: { type: 'string' },
          publicIdentifier: { type: 'string' },
          profileUrl: { type: 'string' },
          pictureUrl: { type: 'string' },
          tagline: { type: 'string' },
          description: { type: 'string' },
          website: { type: 'string' },
          phone: { type: 'string' },
          industry: { type: 'string' },
          employeesCount: { type: 'number' },
          foundedYear: { type: 'number' },
          followersCount: { type: 'number' },
          isFollowing: { type: 'boolean' },
          city: { type: 'string' },
          postalCode: { type: 'string' },
          street: { type: 'string' },
          countryCode: { type: 'string' },
        },
      },
    ],
  },
  handler: linkedinEnrichCompanyActionHandler,
});
