import { isNonEmptyArray } from '@sniptt/guards';
import {
  FIND_COMPANIES_BY_DOMAIN_QUERY,
  FIND_PEOPLE_BY_EMAIL_QUERY,
} from '../../constants/AGENT_CHAT_DOCUMENTS';
import { escapeForIlike, isDefined } from 'twenty-shared/utils';
import { GraphqlRequestError } from '../../errors/GraphqlRequestError';
import { type ContactMatches } from '../../types/ContactMatches';
import { type ObjectMetadata } from '../../types/ObjectMetadata';
import { type RecordSummary } from '../../types/RecordSummary';
import { fetchObjectMetadata } from '../metadata/fetchObjectMetadata';
import { requestGraphql } from '../requestGraphql';
import { requireFreshSession } from '../requireFreshSession';
import { findObjectMetadata } from './findObjectMetadata';
import { getCompanyDomain } from './getCompanyDomain';
import { hasEmailAddress } from './hasEmailAddress';
import { hasWebsiteDomain } from './hasWebsiteDomain';
import { toRecordSummary } from './toRecordSummary';

type Connection = { edges: { node: Record<string, unknown> }[] };

// A bare %domain% also matches notacme.com, and those could fill the result page before the real company
const getWebsitePatterns = (escapedDomain: string) =>
  ['', 'www.', '%://', '%://www.'].flatMap((prefix) => [
    `${prefix}${escapedDomain}`,
    `${prefix}${escapedDomain}/%`,
  ]);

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

  const escapedAddress = escapeForIlike(emailAddress);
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
        // additionalEmails is a JSON array: the quotes make this match a whole address
        { emails: { additionalEmails: { ilike: `%"${escapedAddress}"%` } } },
      ],
    },
  });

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
      or: getWebsitePatterns(escapeForIlike(domain)).map((pattern) => ({
        domainName: { primaryLinkUrl: { ilike: pattern } },
      })),
    },
  }).catch((error: unknown) => {
    // The company is only a fallback, so a role that cannot read companies still gets no matches
    if (error instanceof GraphqlRequestError) {
      return [];
    }

    throw error;
  });

  return { people, companies };
};
