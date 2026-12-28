import { ApolloClient, ApolloLink, gql, InMemoryCache } from '@apollo/client';
import { ApolloProvider } from '@apollo/client/react';
import { act, renderHook } from '@testing-library/react';
import { type ReactNode } from 'react';
import { Observable } from 'rxjs';

import { useUpdateOneRecord } from '@/object-record/hooks/useUpdateOneRecord';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';
import { generateMockRecordConnection } from '~/testing/utils/generateMockRecordConnection';

jest.mock('@/object-record/hooks/useRefetchAggregateQueries', () => ({
  useRefetchAggregateQueries: () => ({ refetchAggregateQueries: jest.fn() }),
}));

const COMPANY_ID = '20202020-0000-4000-8000-000000000001';
const PERSON_ID = '20202020-0000-4000-8000-000000000002';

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
                  jobTitle
                }
              }
            }
          }
        }
      }
    }
  `,
  variables: { filter: { people: { city: { eq: 'Paris' } } } },
};

const renderUpdateOneRecord = () => {
  const people = generateMockRecordConnection({
    objectNameSingular: 'person',
    records: [
      { id: PERSON_ID, companyId: COMPANY_ID, city: 'Paris', jobTitle: 'CEO' },
    ],
  });
  const cache = new InMemoryCache();
  cache.writeQuery({
    ...companiesQuery,
    data: {
      companies: {
        __typename: 'CompanyConnection',
        edges: [
          {
            __typename: 'CompanyEdge',
            node: { __typename: 'Company', id: COMPANY_ID, people },
          },
        ],
      },
    },
  });

  let savedPerson = people.edges[0].node;
  const pendingRequests: { confirm: () => void; reject: () => void }[] = [];
  const link = new ApolloLink(
    ({ variables }) =>
      new Observable((observer) => {
        pendingRequests.push({
          confirm: () => {
            savedPerson = { ...savedPerson, ...variables.input };
            observer.next({ data: { updatePerson: savedPerson } });
            observer.complete();
          },
          reject: () => observer.error(new Error('Rejected')),
        });
      }),
  );
  const client = new ApolloClient({ cache, link });
  const MetadataWrapper = getJestMetadataAndApolloMocksWrapper({});

  const { result } = renderHook(() => useUpdateOneRecord(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <MetadataWrapper>
        <ApolloProvider client={client}>{children}</ApolloProvider>
      </MetadataWrapper>
    ),
  });

  return {
    pendingRequests,
    updatePerson: (input: Record<string, unknown>) =>
      result.current
        .updateOneRecord({
          objectNameSingular: 'person',
          idToUpdate: PERSON_ID,
          updateOneRecordInput: input,
        })
        .catch(() => undefined),
    getListedCompanyCount: () =>
      cache.readQuery<{ companies: { edges: unknown[] } }>({
        ...companiesQuery,
        optimistic: true,
      })?.companies.edges.length,
  };
};

describe('useUpdateOneRecord on lists filtered through a relation', () => {
  it.each([
    { outcome: 'confirm' as const, remaining: 0 },
    { outcome: 'reject' as const, remaining: 1 },
  ])(
    'hides the company while its last match is saved and leaves $remaining on $outcome',
    async ({ outcome, remaining }) => {
      const { updatePerson, pendingRequests, getListedCompanyCount } =
        renderUpdateOneRecord();

      const update = updatePerson({ city: 'London' });
      expect(getListedCompanyCount()).toBe(0);

      await act(async () => {
        pendingRequests[0][outcome]();
        await update;
      });
      expect(getListedCompanyCount()).toBe(remaining);
    },
  );

  it('keeps the company out when a newer update of the same person overlaps', async () => {
    const { updatePerson, pendingRequests, getListedCompanyCount } =
      renderUpdateOneRecord();

    const move = updatePerson({ city: 'London' });
    const rename = updatePerson({ jobTitle: 'CTO' });

    await act(async () => {
      pendingRequests[0].confirm();
      await move;
    });
    expect(getListedCompanyCount()).toBe(0);

    await act(async () => {
      pendingRequests[1].confirm();
      await rename;
    });
    expect(getListedCompanyCount()).toBe(0);
  });
});
