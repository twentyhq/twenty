import { isNonEmptyArray } from '@sniptt/guards';
import {
  FIND_COMPANIES_BY_DOMAIN_QUERY,
  FIND_PEOPLE_BY_EMAIL_QUERY,
} from '../../constants/AGENT_CHAT_DOCUMENTS';
import { isDefined } from 'twenty-shared/utils';
import { type ContactMatches } from '../../types/ContactMatches';
import { type ObjectMetadata } from '../../types/ObjectMetadata';
import { type RecordSummary } from '../../types/RecordSummary';
import { fetchObjectMetadata } from '../metadata/fetchObjectMetadata';
import { requestGraphql } from '../requestGraphql';
import { requireFreshSession } from '../requireFreshSession';
import { findObjectMetadata } from './findObjectMetadata';
import { escapeLikePattern } from './escapeLikePattern';
import { getCompanyDomain } from './getCompanyDomain';
import { hasEmailAddress } from './hasEmailAddress';
import { hasWebsiteDomain } from './hasWebsiteDomain';
import { toRecordSummary } from './toRecordSummary';

type Connection = { edges: { node: Record<string, unknown> }[] };

const queryRecords = async ({
  query,
  connectionName,
  filter,
  objectMetadata,
  isMatch,
}: {
  query: string;
  connectionName: string;
  filter: Record<string, unknown>;
  objectMetadata: ObjectMetadata | undefined;
  isMatch: (record: Record<string, unknown>) => boolean;
}): Promise<RecordSummary[]> => {
  if (!isDefined(objectMetadata)) {
    return [];
  }

  const data = await requestGraphql<Record<string, Connection>>({
    session: await requireFreshSession(),
    endpoint: 'graphql',
    query,
    variables: { filter },
  });

  return data[connectionName].edges
    .map(({ node }) => node)
    .filter(isMatch)
    .map((node) => toRecordSummary({ objectMetadata, record: node }));
};

export const findContactMatches = async (
  emailAddress: string,
): Promise<ContactMatches> => {
  const objectMetadataItems = await fetchObjectMetadata();
  const domain = getCompanyDomain(emailAddress);

  const escapedAddress = escapeLikePattern(emailAddress);
  const people = await queryRecords({
    query: FIND_PEOPLE_BY_EMAIL_QUERY,
    connectionName: 'people',
    objectMetadata: findObjectMetadata({
      objectMetadataItems,
      objectName: 'person',
    }),
    isMatch: (record) => hasEmailAddress({ record, emailAddress }),
    filter: {
      or: [
        { emails: { primaryEmail: { ilike: escapedAddress } } },
        { emails: { additionalEmails: { ilike: `%${escapedAddress}%` } } },
      ],
    },
  });

  // The company is only a fallback, so a role that cannot read companies still finds people
  if (isNonEmptyArray(people) || !isDefined(domain)) {
    return { people, companies: [] };
  }

  const companies = await queryRecords({
    query: FIND_COMPANIES_BY_DOMAIN_QUERY,
    connectionName: 'companies',
    objectMetadata: findObjectMetadata({
      objectMetadataItems,
      objectName: 'company',
    }),
    isMatch: (record) => hasWebsiteDomain({ record, domain }),
    filter: {
      domainName: {
        primaryLinkUrl: { ilike: `%${escapeLikePattern(domain)}%` },
      },
    },
  });

  return { people, companies };
};
