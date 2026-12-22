import { type CoreApiClient } from 'twenty-client-sdk/core';

import { type GoogleChatLinkPreviewRecord } from 'src/logic-functions/types/google-chat-link-preview-record.type';
import { type GoogleChatRecordLink } from 'src/logic-functions/types/google-chat-record-link.type';

const FULL_NAME = { firstName: true, lastName: true };

const RECORD_SELECTIONS = {
  person: {
    queryField: 'people',
    node: {
      name: FULL_NAME,
      jobTitle: true,
      emails: { primaryEmail: true },
      company: { name: true },
    },
  },
  company: {
    queryField: 'companies',
    node: {
      name: true,
      domainName: { primaryLinkUrl: true },
      address: { addressCity: true },
      accountOwner: { name: FULL_NAME },
    },
  },
  opportunity: {
    queryField: 'opportunities',
    node: {
      name: true,
      stage: true,
      amount: { amountMicros: true, currencyCode: true },
      closeDate: true,
      company: { name: true },
    },
  },
} as const;

type RecordConnection = { edges?: { node?: GoogleChatLinkPreviewRecord }[] };

export const findGoogleChatLinkPreviewRecord = async ({
  client,
  recordLink,
}: {
  client: Pick<CoreApiClient, 'query'>;
  recordLink: GoogleChatRecordLink;
}): Promise<GoogleChatLinkPreviewRecord | undefined> => {
  const { queryField, node } = RECORD_SELECTIONS[recordLink.objectNameSingular];

  const queryResult: Record<string, RecordConnection | undefined> =
    await client.query({
      [queryField]: {
        __args: { filter: { id: { eq: recordLink.recordId } }, first: 1 },
        edges: { node },
      },
    });

  return queryResult[queryField]?.edges?.[0]?.node;
};
