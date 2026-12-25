import { isNonEmptyString, isString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import { type LogicFunctionExecutionContext } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { LINKEDIN_CONNECTED_ACCOUNT_INPUT_SCHEMA_PROPERTY } from 'src/constants/linkedin-connected-account-input-schema-property.constant';
import { LINKEDIN_SENDER_ACCOUNT_TOOL_INPUT_SCHEMA_PROPERTY } from 'src/constants/linkedin-sender-account-tool-input-schema-property.constant';
import { LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS } from 'src/constants/linkedin-send-message-timeout-seconds.constant';
import {
  LINKEDIN_SEARCH_PEOPLE_ACTION_UNIVERSAL_IDENTIFIER,
  USE_LINKEDIN_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';
import { collectLinkedinSearchResults } from 'src/logic-functions/utils/collect-linkedin-search-results.util';
import { findLinkedinActionSenderOrThrow } from 'src/logic-functions/utils/find-linkedin-action-sender-or-throw.util';
import { getLinkedinSearchMaxResultsOrThrow } from 'src/logic-functions/utils/get-linkedin-search-max-results-or-throw.util';
import { getLinkedinSendDeadlineAtMs } from 'src/logic-functions/utils/get-linkedin-send-deadline-at-ms.util';
import { searchUnipilePeople } from 'src/unipile/utils/search-unipile-people.util';

const NETWORK_DISTANCE_BY_OPTION: Record<string, 1 | 2 | 3> = {
  '1st': 1,
  '2nd': 2,
  '3rd+': 3,
};

type LinkedinSearchPeopleActionInput = {
  connectedAccountId?: unknown;
  senderAccount?: unknown;
  keywords?: unknown;
  firstName?: unknown;
  lastName?: unknown;
  title?: unknown;
  company?: unknown;
  networkDistance?: unknown;
  maxResults?: unknown;
};

const getTrimmedString = (value: unknown): string | undefined => {
  const trimmed = isString(value) ? value.trim() : '';

  return isNonEmptyString(trimmed) ? trimmed : undefined;
};

export const linkedinSearchPeopleActionHandler = async (
  {
    connectedAccountId,
    senderAccount,
    keywords,
    firstName,
    lastName,
    title,
    company,
    networkDistance,
    maxResults,
  }: LinkedinSearchPeopleActionInput,
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>,
) => {
  const advancedKeywords = {
    first_name: getTrimmedString(firstName),
    last_name: getTrimmedString(lastName),
    title: getTrimmedString(title),
    company: getTrimmedString(company),
  };
  const trimmedKeywords = getTrimmedString(keywords);

  if (
    !isDefined(trimmedKeywords) &&
    Object.values(advancedKeywords).every((value) => !isDefined(value))
  ) {
    throw new Error(
      'Fill at least one of keywords, first name, last name, title or company.',
    );
  }

  const distanceOption = getTrimmedString(networkDistance);
  const distance = isDefined(distanceOption)
    ? NETWORK_DISTANCE_BY_OPTION[distanceOption]
    : undefined;

  if (isDefined(distanceOption) && !isDefined(distance)) {
    throw new Error(`Unknown network distance "${distanceOption}".`);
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
      searchUnipilePeople({
        accountId: unipileAccountId,
        filters: {
          keywords: trimmedKeywords,
          network_distance: distance,
          advanced_keywords: advancedKeywords,
        },
        cursor,
        deadlineAtMs,
      }),
  });

  return {
    people: results.map((person) => ({
      providerId: person.id,
      name: person.display_name,
      headline: person.headline ?? null,
      location: person.location ?? null,
      publicIdentifier: person.public_identifier ?? null,
      profileUrl: person.profile_url ?? null,
      pictureUrl: person.public_picture_url ?? null,
      networkDistance: person.network_distance,
    })),
    count: results.length,
    totalCount,
  };
};

export default defineLogicFunction({
  universalIdentifier: LINKEDIN_SEARCH_PEOPLE_ACTION_UNIVERSAL_IDENTIFIER,
  name: 'linkedin-search-people-action',
  requiredPermissionFlagUniversalIdentifiers: [
    USE_LINKEDIN_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER,
  ],
  description:
    'Searches LinkedIn people from a connected LinkedIn account by keywords, name, title, company and network distance.',
  timeoutSeconds: LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS,
  toolTriggerSettings: {
    inputSchema: {
      type: 'object',
      properties: {
        keywords: { type: 'string', description: 'Search keywords.' },
        firstName: { type: 'string' },
        lastName: { type: 'string' },
        title: { type: 'string', description: 'Job title.' },
        company: { type: 'string', description: 'Current company name.' },
        networkDistance: {
          type: 'string',
          enum: Object.keys(NETWORK_DISTANCE_BY_OPTION),
        },
        maxResults: {
          type: 'number',
          description: 'Maximum number of results, up to 50.',
        },
        senderAccount: LINKEDIN_SENDER_ACCOUNT_TOOL_INPUT_SCHEMA_PROPERTY,
      },
    },
  },
  workflowActionTriggerSettings: {
    label: 'Search People',
    icon: 'IconBrandLinkedin',
    inputSchema: [
      {
        type: 'object',
        properties: {
          connectedAccountId: LINKEDIN_CONNECTED_ACCOUNT_INPUT_SCHEMA_PROPERTY,
          keywords: { type: 'string', label: 'Keywords' },
          firstName: { type: 'string', label: 'First name' },
          lastName: { type: 'string', label: 'Last name' },
          title: { type: 'string', label: 'Job title' },
          company: { type: 'string', label: 'Company' },
          networkDistance: {
            type: 'string',
            label: 'Network distance',
            enum: Object.keys(NETWORK_DISTANCE_BY_OPTION),
          },
          maxResults: { type: 'number', label: 'Max results (up to 50)' },
        },
      },
    ],
    outputSchema: [
      {
        type: 'object',
        properties: {
          people: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                providerId: { type: 'string' },
                name: { type: 'string' },
                headline: { type: 'string' },
                location: { type: 'string' },
                publicIdentifier: { type: 'string' },
                profileUrl: { type: 'string' },
                pictureUrl: { type: 'string' },
                networkDistance: { type: 'string' },
              },
            },
          },
          count: { type: 'number' },
          totalCount: { type: 'number' },
        },
      },
    ],
  },
  handler: linkedinSearchPeopleActionHandler,
});
