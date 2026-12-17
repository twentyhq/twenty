import { isNonEmptyString, isString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import { type LogicFunctionExecutionContext } from 'twenty-sdk/logic-function';

import { LINKEDIN_CONNECTED_ACCOUNT_INPUT_SCHEMA_PROPERTY } from 'src/constants/linkedin-connected-account-input-schema-property.constant';
import { LINKEDIN_SENDER_ACCOUNT_TOOL_INPUT_SCHEMA_PROPERTY } from 'src/constants/linkedin-sender-account-tool-input-schema-property.constant';
import { LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS } from 'src/constants/linkedin-send-message-timeout-seconds.constant';
import {
  LINKEDIN_SEARCH_COMPANIES_ACTION_UNIVERSAL_IDENTIFIER,
  USE_LINKEDIN_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';
import { collectLinkedinSearchResults } from 'src/logic-functions/utils/collect-linkedin-search-results.util';
import { findLinkedinActionSenderOrThrow } from 'src/logic-functions/utils/find-linkedin-action-sender-or-throw.util';
import { getLinkedinSearchMaxResultsOrThrow } from 'src/logic-functions/utils/get-linkedin-search-max-results-or-throw.util';
import { getLinkedinSendDeadlineAtMs } from 'src/logic-functions/utils/get-linkedin-send-deadline-at-ms.util';
import { searchUnipileCompanies } from 'src/unipile/utils/search-unipile-companies.util';

type LinkedinSearchCompaniesActionInput = {
  connectedAccountId?: unknown;
  senderAccount?: unknown;
  keywords?: unknown;
  maxResults?: unknown;
};

export const linkedinSearchCompaniesActionHandler = async (
  {
    connectedAccountId,
    senderAccount,
    keywords,
    maxResults,
  }: LinkedinSearchCompaniesActionInput,
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>,
) => {
  const trimmedKeywords = isString(keywords) ? keywords.trim() : '';

  if (!isNonEmptyString(trimmedKeywords)) {
    throw new Error('keywords is required.');
  }

  const resultLimit = getLinkedinSearchMaxResultsOrThrow(maxResults);
  const deadlineAtMs = getLinkedinSendDeadlineAtMs();

  const { unipileAccountId } = await findLinkedinActionSenderOrThrow({
    connectedAccountId,
    senderAccount,
    context,
  });

  const { results, totalCount } = await collectLinkedinSearchResults({
    unipileAccountId,
    maxResults: resultLimit,
    fetchPage: (cursor) =>
      searchUnipileCompanies({
        accountId: unipileAccountId,
        filters: { keywords: trimmedKeywords },
        cursor,
        deadlineAtMs,
      }),
  });

  return {
    companies: results.map((company) => ({
      companyId: company.id,
      name: company.display_name,
      industry: company.industry ?? null,
      location: company.location ?? null,
      summary: company.summary ?? null,
      followersCount: company.followers_count ?? null,
      publicIdentifier: company.public_identifier ?? null,
      profileUrl: company.profile_url ?? null,
      pictureUrl: company.public_picture_url ?? null,
    })),
    count: results.length,
    totalCount,
  };
};

export default defineLogicFunction({
  universalIdentifier: LINKEDIN_SEARCH_COMPANIES_ACTION_UNIVERSAL_IDENTIFIER,
  name: 'linkedin-search-companies-action',
  requiredPermissionFlagUniversalIdentifiers: [
    USE_LINKEDIN_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER,
  ],
  description:
    'Searches LinkedIn company pages by keywords from a connected LinkedIn account.',
  timeoutSeconds: LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS,
  toolTriggerSettings: {
    inputSchema: {
      type: 'object',
      properties: {
        keywords: { type: 'string', description: 'Search keywords.' },
        maxResults: {
          type: 'number',
          description: 'Maximum number of results, up to 50.',
        },
        senderAccount: LINKEDIN_SENDER_ACCOUNT_TOOL_INPUT_SCHEMA_PROPERTY,
      },
    },
  },
  workflowActionTriggerSettings: {
    label: 'Search Companies',
    icon: 'IconBrandLinkedin',
    inputSchema: [
      {
        type: 'object',
        properties: {
          connectedAccountId: LINKEDIN_CONNECTED_ACCOUNT_INPUT_SCHEMA_PROPERTY,
          keywords: { type: 'string', label: 'Keywords' },
          maxResults: { type: 'number', label: 'Max results (up to 50)' },
        },
      },
    ],
    outputSchema: [
      {
        type: 'object',
        properties: {
          companies: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                companyId: { type: 'string' },
                name: { type: 'string' },
                industry: { type: 'string' },
                location: { type: 'string' },
                summary: { type: 'string' },
                followersCount: { type: 'number' },
                publicIdentifier: { type: 'string' },
                profileUrl: { type: 'string' },
                pictureUrl: { type: 'string' },
              },
            },
          },
          count: { type: 'number' },
          totalCount: { type: 'number' },
        },
      },
    ],
  },
  handler: linkedinSearchCompaniesActionHandler,
});
