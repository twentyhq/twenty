import { gql, InMemoryCache } from '@apollo/client';

import { triggerUpdateRecordOptimisticEffect } from '@/apollo/optimistic-effect/utils/triggerUpdateRecordOptimisticEffect';
import { triggerUpdateRelationFilteredQueriesOptimisticEffect } from '@/apollo/optimistic-effect/utils/triggerUpdateRelationFilteredQueriesOptimisticEffect';
import { trackLatestRecordUpdate } from '@/object-record/utils/trackLatestRecordUpdate';
import { generateMockRecordConnection } from '~/testing/utils/generateMockRecordConnection';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';
import { getTestEnrichedObjectMetadataItemsMock } from '~/testing/utils/getTestEnrichedObjectMetadataItemsMock';

const objectMetadataItems = getTestEnrichedObjectMetadataItemsMock();
const companyId = 'company-1';
const updatedAt = '2026-01-01T00:00:00.000Z';
const person = {
  __typename: 'Person',
  id: 'person-1',
  companyId,
  updatedAt,
  city: 'Paris',
};

const companiesQuery = {
  query: gql`
    query Companies($filter: CompanyFilterInput) {
      companies(filter: $filter) {
        edges {
          node {
            id
            people {
              edges {
                node {
                  id
                  companyId
                  updatedAt
                  city
                }
              }
              totalCount
            }
          }
        }
        pageInfo {
          endCursor
          hasNextPage
        }
        totalCount
      }
    }
  `,
  variables: { filter: { people: { city: { eq: 'Paris' } } } },
};

describe('triggerUpdateRelationFilteredQueriesOptimisticEffect', () => {
  it.each([
    {
      hasAnotherMatchingPerson: false,
      totalCount: 1,
      remainingCompanyCount: 0,
    },
    { hasAnotherMatchingPerson: true, totalCount: 2, remainingCompanyCount: 1 },
    {
      hasAnotherMatchingPerson: false,
      totalCount: 2,
      remainingCompanyCount: 1,
    },
  ])(
    'rechecks the loaded company with another match $hasAnotherMatchingPerson and $totalCount people',
    ({ hasAnotherMatchingPerson, totalCount, remainingCompanyCount }) => {
      const cache = new InMemoryCache();
      const people = generateMockRecordConnection({
        objectNameSingular: 'person',
        records: hasAnotherMatchingPerson
          ? [person, { ...person, id: 'person-2' }]
          : [person],
      });
      const pageInfo = { endCursor: 'server-cursor', hasNextPage: true };
      const companies = {
        __typename: 'CompanyConnection',
        edges: [
          {
            __typename: 'CompanyEdge',
            node: {
              __typename: 'Company',
              id: companyId,
              people: { ...people, totalCount },
            },
          },
        ],
        pageInfo,
        totalCount: 3,
      };
      cache.writeQuery({ ...companiesQuery, data: { companies } });
      cache.modify({
        id: cache.identify(person),
        fields: { city: () => 'London' },
      });
      const optimisticLayerId = 'move-to-london';
      triggerUpdateRecordOptimisticEffect({
        cache,
        objectMetadataItems,
        objectMetadataItem: getMockObjectMetadataItemOrThrow('person'),
        currentRecord: person,
        updatedRecord: { ...person, city: 'London' },
        objectPermissionsByObjectMetadataId: {},
        upsertRecordsInStore: jest.fn(),
        optimisticLayerId,
      });

      expect(
        cache.readQuery({ ...companiesQuery, optimistic: true }),
      ).toMatchObject({
        companies: {
          edges:
            remainingCompanyCount === 1 ? [{ node: { id: companyId } }] : [],
          totalCount: 2 + remainingCompanyCount,
          pageInfo,
        },
      });
      cache.removeOptimistic(optimisticLayerId);
      expect(
        cache.readQuery({ ...companiesQuery, optimistic: true }),
      ).toMatchObject({
        companies: {
          edges: [{ node: { id: companyId } }],
          totalCount: 3,
          pageInfo,
        },
      });
    },
  );

  it('keeps a company whose loaded people did not match before the update', () => {
    const cache = new InMemoryCache();
    const personAlreadyInRome = { ...person, city: 'Rome' };
    const people = generateMockRecordConnection({
      objectNameSingular: 'person',
      records: [personAlreadyInRome],
    });
    const companies = {
      __typename: 'CompanyConnection',
      edges: [
        {
          __typename: 'CompanyEdge',
          node: { __typename: 'Company', id: companyId, people },
        },
      ],
      pageInfo: { endCursor: 'server-cursor', hasNextPage: false },
      totalCount: 1,
    };
    cache.writeQuery({ ...companiesQuery, data: { companies } });

    triggerUpdateRelationFilteredQueriesOptimisticEffect({
      cache,
      objectMetadataItems,
      updatedObjectNameSingular: 'person',
      recordsBeforeUpdate: [personAlreadyInRome],
    });

    expect(cache.readQuery(companiesQuery)).toMatchObject({
      companies: { edges: [{ node: { id: companyId } }], totalCount: 1 },
    });
  });

  it('keeps a company while the move of its other matching person is not saved', () => {
    const cache = new InMemoryCache();
    const otherPerson = { ...person, id: 'person-2' };
    const people = generateMockRecordConnection({
      objectNameSingular: 'person',
      records: [
        { ...person, city: 'London' },
        { ...otherPerson, city: 'London' },
      ],
    });
    const companies = {
      __typename: 'CompanyConnection',
      edges: [
        {
          __typename: 'CompanyEdge',
          node: { __typename: 'Company', id: companyId, people },
        },
      ],
      pageInfo: { endCursor: 'server-cursor', hasNextPage: false },
      totalCount: 1,
    };
    cache.writeQuery({ ...companiesQuery, data: { companies } });
    const otherPersonUpdate = trackLatestRecordUpdate({
      recordId: otherPerson.id,
      recordBeforeUpdate: otherPerson,
    });

    triggerUpdateRelationFilteredQueriesOptimisticEffect({
      cache,
      objectMetadataItems,
      updatedObjectNameSingular: 'person',
      recordsBeforeUpdate: [person],
    });
    expect(cache.readQuery(companiesQuery)).toMatchObject({
      companies: { edges: [{ node: { id: companyId } }], totalCount: 1 },
    });

    triggerUpdateRelationFilteredQueriesOptimisticEffect({
      cache,
      objectMetadataItems,
      updatedObjectNameSingular: 'person',
      recordsBeforeUpdate: [otherPerson],
    });
    otherPersonUpdate.settle();
    expect(cache.readQuery(companiesQuery)).toMatchObject({
      companies: { edges: [], totalCount: 0 },
    });
  });

  it('updates people filtered by their company without loading the inverse relation', () => {
    const cache = new InMemoryCache();
    const query = {
      query: gql`
        query People($filter: PersonFilterInput) {
          people(filter: $filter) {
            edges {
              node {
                id
                companyId
                company {
                  id
                  updatedAt
                  name
                }
              }
            }
            totalCount
          }
        }
      `,
      variables: { filter: { company: { name: { eq: 'Acme' } } } },
    };
    const company = {
      __typename: 'Company',
      id: companyId,
      name: 'Acme',
      updatedAt,
    };
    const people = generateMockRecordConnection({
      objectNameSingular: 'person',
      records: [
        { ...person, company },
        { ...person, id: 'moved', company, companyId: 'other' },
      ],
    });
    cache.writeQuery({ ...query, data: { people } });
    cache.modify({
      id: cache.identify(company),
      fields: { name: () => 'Other' },
    });
    triggerUpdateRelationFilteredQueriesOptimisticEffect({
      cache,
      objectMetadataItems,
      updatedObjectNameSingular: 'company',
      recordsBeforeUpdate: [company],
    });
    expect(cache.readQuery(query)).toMatchObject({
      people: { edges: [{ node: { id: 'moved' } }], totalCount: 1 },
    });
  });
});
