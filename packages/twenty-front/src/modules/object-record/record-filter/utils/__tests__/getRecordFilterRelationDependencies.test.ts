import { type RecordGqlOperationFilter } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { getRecordFilterRelationDependencies } from '@/object-record/record-filter/utils/getRecordFilterRelationDependencies';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const company = getMockObjectMetadataItemOrThrow('company');
const person = getMockObjectMetadataItemOrThrow('person');
const objectMetadataItemsByIdMap = new Map([
  [company.id, company],
  [person.id, person],
]);

const getCompanyDependencies = (filter: RecordGqlOperationFilter) =>
  getRecordFilterRelationDependencies({
    filter,
    objectMetadataItem: company,
    objectMetadataItemsByIdMap,
  });

describe('getRecordFilterRelationDependencies', () => {
  it('subscribes once to a one-to-many target and tracks the fields its branches read', () => {
    expect(
      getCompanyDependencies({
        or: [
          {
            people: {
              city: { eq: 'Paris' },
              updatedAt: { ltField: 'company.updatedAt' },
            },
          },
          {
            people: {
              city: { eq: 'Lyon' },
              createdAt: { gteField: 'deletedAt' },
            },
          },
        ],
      }),
    ).toEqual({
      gqlFieldsNeededByFilter: {
        updatedAt: true,
        people: {
          id: true,
          companyId: true,
          city: true,
          createdAt: true,
          updatedAt: true,
          deletedAt: true,
        },
      },
      sourceFields: new Set(['updatedAt']),
      subscriptions: [
        {
          objectNameSingular: 'person',
          filter: {
            or: [{ city: { eq: 'Paris' } }, { city: { eq: 'Lyon' } }],
          },
          fields: new Set([
            'company',
            'companyId',
            'city',
            'updatedAt',
            'createdAt',
            'deletedAt',
          ]),
          sourceJoinColumns: new Set(),
          targetJoinColumns: new Set(['companyId']),
        },
      ],
    });
  });

  it('only adds fields to one-to-many collections already requested by the list', () => {
    const params = {
      filter: { people: { city: { eq: 'Paris' } } },
      objectMetadataItem: company,
      objectMetadataItemsByIdMap,
    };

    expect(
      getRecordFilterRelationDependencies({
        ...params,
        selectedRecordGqlFields: { id: true },
      }).gqlFieldsNeededByFilter,
    ).not.toHaveProperty('people');

    expect(
      getRecordFilterRelationDependencies({
        ...params,
        selectedRecordGqlFields: { people: { id: true } },
      }).gqlFieldsNeededByFilter,
    ).toMatchObject({ people: { city: true } });
  });

  it('keeps the subscription unrestricted when one branch only compares fields', () => {
    expect(
      getCompanyDependencies({
        or: [
          { people: { city: { eq: 'Paris' } } },
          { people: { updatedAt: { ltField: 'company.updatedAt' } } },
        ],
      }).subscriptions,
    ).toMatchObject([{ objectNameSingular: 'person', filter: {} }]);
  });

  it('skips direct fields and relation IDs', () => {
    expect(
      getCompanyDependencies({
        name: { like: '%Acme%' },
        people: { is: 'NULL' },
        accountOwnerId: { in: ['20202020-0000-4000-8000-000000000001'] },
      }).subscriptions,
    ).toEqual([]);
  });

  it.each([
    { filter: { targetCompanyId: { eq: company.id } }, canBeEvaluated: true },
    {
      filter: { targetCompany: { name: { eq: 'Acme' } } },
      canBeEvaluated: false,
    },
    { filter: { deletedField: { eq: 'Acme' } }, canBeEvaluated: false },
  ])(
    'returns the fields of $filter only if the cache can evaluate it',
    ({ filter, canBeEvaluated }) => {
      const { gqlFieldsNeededByFilter } = getRecordFilterRelationDependencies({
        filter,
        objectMetadataItem: getMockObjectMetadataItemOrThrow('noteTarget'),
        objectMetadataItemsByIdMap,
      });

      expect(isDefined(gqlFieldsNeededByFilter)).toBe(canBeEvaluated);
    },
  );

  it('tracks the join column on the source of a many-to-one relation', () => {
    const { sourceFields, subscriptions, gqlFieldsNeededByFilter } =
      getRecordFilterRelationDependencies({
        filter: { company: { name: { eq: 'Acme' } } },
        objectMetadataItem: person,
        selectedRecordGqlFields: { id: true },
        objectMetadataItemsByIdMap,
      });

    expect(gqlFieldsNeededByFilter).toEqual({
      companyId: true,
      company: { id: true, name: true, updatedAt: true },
    });
    expect(subscriptions[0].sourceJoinColumns).toEqual(new Set(['companyId']));
    expect(sourceFields).toEqual(new Set(['company', 'companyId']));
  });
});
