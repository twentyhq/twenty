import {
  FIND_COMPANIES_BY_DOMAIN_QUERY,
  FIND_PEOPLE_BY_EMAIL_QUERY,
} from '../../constants/AGENT_CHAT_DOCUMENTS';
import { type ContactMatches } from '../../types/ContactMatches';
import { type ObjectMetadata } from '../../types/ObjectMetadata';
import { type RecordSummary } from '../../types/RecordSummary';
import { fetchObjectMetadata } from '../metadata/fetchObjectMetadata';
import { requestGraphql } from '../requestGraphql';
import { requireFreshSession } from '../requireFreshSession';
import { findObjectMetadata } from './findObjectMetadata';
import { getCompanyDomain } from './getCompanyDomain';
import { toRecordSummary } from './toRecordSummary';

type Connection = { edges: { node: Record<string, unknown> }[] };

const queryRecords = async ({
  query,
  connectionName,
  filter,
  objectMetadata,
}: {
  query: string;
  connectionName: string;
  filter: Record<string, unknown>;
  objectMetadata: ObjectMetadata | undefined;
}): Promise<RecordSummary[]> => {
  if (objectMetadata === undefined) {
    return [];
  }

  const data = await requestGraphql<Record<string, Connection>>({
    session: await requireFreshSession(),
    endpoint: 'graphql',
    query,
    variables: { filter },
  });

  return data[connectionName].edges.map(({ node }) =>
    toRecordSummary(objectMetadata, node),
  );
};

export const findContactMatches = async (
  emailAddress: string,
): Promise<ContactMatches> => {
  const objectMetadataItems = await fetchObjectMetadata();
  const domain = getCompanyDomain(emailAddress);

  const [people, companies] = await Promise.all([
    queryRecords({
      query: FIND_PEOPLE_BY_EMAIL_QUERY,
      connectionName: 'people',
      objectMetadata: findObjectMetadata(objectMetadataItems, 'person'),
      filter: {
        or: [
          { emails: { primaryEmail: { ilike: emailAddress } } },
          { emails: { additionalEmails: { like: `%${emailAddress}%` } } },
        ],
      },
    }),
    domain === null
      ? Promise.resolve([])
      : queryRecords({
          query: FIND_COMPANIES_BY_DOMAIN_QUERY,
          connectionName: 'companies',
          objectMetadata: findObjectMetadata(objectMetadataItems, 'company'),
          filter: { domainName: { primaryLinkUrl: { ilike: `%${domain}%` } } },
        }),
  ]);

  return { people, companies };
};
