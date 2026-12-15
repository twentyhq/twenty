import { getDefaultObjectPermissions } from '@/object-metadata/utils/getDefaultObjectPermissions';
import { generateFindManyRecordsQuery } from '@/object-record/utils/generateFindManyRecordsQuery';
import { InMemoryCache } from '@apollo/client';
import { print } from 'graphql';
import {
  type RecordGqlFields,
  type RecordGqlFieldsRelationWithArguments,
} from 'twenty-shared/types';
import { computeRelationWithArgumentsResponseKey } from 'twenty-shared/utils';
import { generateMockRecordConnection } from '~/testing/utils/generateMockRecordConnection';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';
import { getTestEnrichedObjectMetadataItemsMock } from '~/testing/utils/getTestEnrichedObjectMetadataItemsMock';

const objectMetadataItems = getTestEnrichedObjectMetadataItemsMock();
const companyObjectMetadataItem = getMockObjectMetadataItemOrThrow('company');
const personObjectMetadataItem = getMockObjectMetadataItemOrThrow('person');

const peopleInParis: RecordGqlFieldsRelationWithArguments = {
  relationFieldName: 'people',
  filter: { city: { eq: 'Paris' } },
  first: 1,
  recordGqlFields: { id: true },
};

const responseKey = computeRelationWithArgumentsResponseKey(peopleInParis);

const generateQuery = ({
  extraRecordGqlFields = { [responseKey]: peopleInParis },
  canReadPeople = true,
  shouldIncludeTotalCount,
}: {
  extraRecordGqlFields?: RecordGqlFields;
  canReadPeople?: boolean;
  shouldIncludeTotalCount?: boolean;
} = {}) => {
  const { query, variables } = generateFindManyRecordsQuery({
    objectMetadataItem: companyObjectMetadataItem,
    objectMetadataItems,
    recordGqlFields: { id: true, ...extraRecordGqlFields },
    shouldIncludeTotalCount,
    objectPermissionsByObjectMetadataId: {
      [personObjectMetadataItem.id]: {
        ...getDefaultObjectPermissions(),
        canReadAllRecords: canReadPeople,
      },
    },
  });

  return { query: print(query), variables };
};

describe('generateFindManyRecordsQuery for offset pagination', () => {
  it.each([0, 1])(
    'preserves the latest first-page count after writing offset %i',
    (offset) => {
      const queryParams = {
        objectMetadataItem: personObjectMetadataItem,
        objectMetadataItems,
        objectPermissionsByObjectMetadataId: {},
        recordGqlFields: { id: true } as const,
      };
      const firstPage = {
        query: generateFindManyRecordsQuery(queryParams).query,
        variables: { limit: 1 },
      };
      const offsetPage = {
        query: generateFindManyRecordsQuery({
          ...queryParams,
          shouldIncludeTotalCount: false,
        }).query,
        variables: { limit: 1, offset },
      };
      expect(print(offsetPage.query)).not.toContain('totalCount');

      const cache = new InMemoryCache();
      const firstPageConnection = generateMockRecordConnection({
        objectNameSingular: 'person',
        records: [{ id: 'first-person' }],
      });
      const { __typename, edges, pageInfo } = generateMockRecordConnection({
        objectNameSingular: 'person',
        records: [{ id: 'visible-person' }],
      });
      cache.writeQuery({
        ...firstPage,
        data: { people: { ...firstPageConnection, totalCount: 100 } },
      });
      cache.writeQuery({
        ...firstPage,
        data: { people: { ...firstPageConnection, totalCount: 101 } },
      });
      cache.writeQuery({
        ...offsetPage,
        data: { people: { __typename, edges, pageInfo } },
      });

      expect(cache.readQuery(firstPage)).toMatchObject({
        people: { totalCount: 101, edges: [{ node: { id: 'first-person' } }] },
      });
      expect(cache.readQuery(offsetPage)).toMatchObject({
        people: { edges: [{ node: { id: 'visible-person' } }] },
      });
    },
  );
});

describe('generateFindManyRecordsQuery with relations with arguments', () => {
  it('selects the relation under its response key and passes its arguments as variables', () => {
    const { query, variables } = generateQuery();

    expect(query).toContain(
      `$${responseKey}Filter: PersonFilterInput, $${responseKey}OrderBy: [PersonOrderByInput], $${responseKey}First: Int`,
    );
    expect(query).toContain(`${responseKey}: people(`);
    expect(query).toContain(`filter: $${responseKey}Filter`);
    expect(query).toContain(`orderBy: $${responseKey}OrderBy`);
    expect(query).toContain(`first: $${responseKey}First`);
    expect(variables).toEqual({
      [`${responseKey}Filter`]: { city: { eq: 'Paris' } },
      [`${responseKey}OrderBy`]: undefined,
      [`${responseKey}First`]: 1,
    });
  });

  it('selects the aggregates of the relation even when the root count is omitted', () => {
    const peopleInParisWithTotalCount: RecordGqlFieldsRelationWithArguments = {
      ...peopleInParis,
      aggregateGqlFieldNames: ['totalCount'],
    };

    expect(generateQuery().query).not.toMatch(/totalCount\s+edges/);
    expect(
      generateQuery({
        shouldIncludeTotalCount: false,
        extraRecordGqlFields: {
          [computeRelationWithArgumentsResponseKey(
            peopleInParisWithTotalCount,
          )]: peopleInParisWithTotalCount,
        },
      }).query,
    ).toMatch(/totalCount\s+edges/);
  });

  it('omits edges only for the summary when also listing related records', () => {
    const summary = {
      ...peopleInParis,
      aggregateGqlFieldNames: ['minCreatedAt'],
      recordGqlFields: {},
    };

    const { query } = generateQuery({
      shouldIncludeTotalCount: false,
      extraRecordGqlFields: {
        people: { id: true },
        [computeRelationWithArgumentsResponseKey(summary)]: summary,
      },
    });

    expect(query).toMatch(/people\s*\{\s*edges/);
    expect(query).toMatch(/people\([^)]*\)\s*\{\s*minCreatedAt\s*\}/);
    expect(query).not.toContain('totalCount');
  });

  it('selects a composite field of the related records with its sub-fields', () => {
    const peopleInParisWithEmails: RecordGqlFieldsRelationWithArguments = {
      ...peopleInParis,
      recordGqlFields: { id: true, emails: true },
    };

    expect(
      generateQuery({
        extraRecordGqlFields: {
          [computeRelationWithArgumentsResponseKey(peopleInParisWithEmails)]:
            peopleInParisWithEmails,
        },
      }).query,
    ).toMatch(/emails \{\s+primaryEmail\s+additionalEmails\s+\}/);
  });

  it('selects and declares nothing for an unreadable target', () => {
    expect(generateQuery({ canReadPeople: false })).toEqual(
      generateQuery({ extraRecordGqlFields: {}, canReadPeople: false }),
    );
  });

  it('selects and declares nothing for a field that is not a one-to-many relation', () => {
    const relationToOne = {
      ...peopleInParis,
      relationFieldName: 'accountOwner',
    };

    expect(
      generateQuery({
        extraRecordGqlFields: {
          [computeRelationWithArgumentsResponseKey(relationToOne)]:
            relationToOne,
        },
      }),
    ).toEqual(generateQuery({ extraRecordGqlFields: {} }));
  });

  it('rejects a key that is not derived from the arguments', () => {
    expect(() =>
      generateQuery({ extraRecordGqlFields: { scopedPeople: peopleInParis } }),
    ).toThrow('must be keyed by computeRelationWithArgumentsResponseKey');
  });
});
