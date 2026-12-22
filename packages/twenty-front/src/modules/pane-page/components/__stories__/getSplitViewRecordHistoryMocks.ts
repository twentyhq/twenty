import { graphql, HttpResponse } from 'msw';

import { getEmptyPageInfo } from '@/object-record/cache/utils/getEmptyPageInfo';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { graphqlMocks } from '~/testing/graphqlMocks';
import { mockedCompanyRecords } from '~/testing/mock-data/generated/data/companies/mock-companies-data';

export const getSplitViewRecordHistoryMocks = ({
  relatedPerson,
  onFindManyCompanies,
}: {
  relatedPerson: ObjectRecord;
  onFindManyCompanies: (variables: Record<string, unknown>) => void;
}) => ({
  handlers: [
    graphql.query('MyConnectedAccounts', () =>
      HttpResponse.json({ data: { myConnectedAccounts: [] } }),
    ),
    graphql.query('MyMessageChannels', () =>
      HttpResponse.json({ data: { myMessageChannels: [] } }),
    ),
    graphql.query('MyCalendarChannels', () =>
      HttpResponse.json({ data: { myCalendarChannels: [] } }),
    ),
    graphql.query('FindManyCompanies', ({ variables }) => {
      onFindManyCompanies(variables);

      return HttpResponse.json({
        data: {
          companies: {
            __typename: 'CompanyConnection',
            totalCount: mockedCompanyRecords.length,
            edges: mockedCompanyRecords
              .slice(0, variables.limit)
              .map((node) => ({
                __typename: 'CompanyEdge',
                node,
                cursor: node.id,
              })),
            pageInfo: getEmptyPageInfo(),
          },
        },
      });
    }),
    graphql.query('AggregateCompanies', () =>
      HttpResponse.json({
        data: {
          companies: {
            __typename: 'CompanyConnection',
            totalCount: mockedCompanyRecords.length,
            maxEmployees: 0,
            percentageEmptyLinkedinLink: 0,
            countNotEmptyAddress: 0,
          },
        },
      }),
    ),
    graphql.query('FindOneCompany', () =>
      HttpResponse.json({ data: { company: mockedCompanyRecords[0] } }),
    ),
    graphql.query('FindOnePerson', () =>
      HttpResponse.json({ data: { person: relatedPerson } }),
    ),
    ...graphqlMocks.handlers,
  ],
});
