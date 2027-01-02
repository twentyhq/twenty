import { createManyOperationFactory } from 'test/integration/graphql/utils/create-many-operation-factory.util';
import { deleteManyOperationFactory } from 'test/integration/graphql/utils/delete-many-operation-factory.util';
import { destroyManyOperationFactory } from 'test/integration/graphql/utils/destroy-many-operation-factory.util';
import { findManyOperationFactory } from 'test/integration/graphql/utils/find-many-operation-factory.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { upsertObjectPermissions } from 'test/integration/metadata/suites/object-permission/utils/upsert-object-permissions.util';
import { createApiKeyWithFieldPermission } from 'test/integration/permissions/utils/create-api-key-with-field-permission.util';
import {
  type ApiKeyWithObjectRecordGrants,
  createApiKeyWithObjectRecordGrants,
} from 'test/integration/permissions/utils/create-api-key-with-object-record-grants.util';
import { deleteApiKeysWithObjectRecordGrants } from 'test/integration/permissions/utils/delete-api-keys-with-object-record-grants.util';
import { expectFieldPermissionDeniedResponse } from 'test/integration/permissions/utils/expect-field-permission-denied-response.util';
import { expectPermissionDeniedResponse } from 'test/integration/permissions/utils/expect-permission-denied-response.util';
import { findObjectMetadataIdByName } from 'test/integration/utils/find-object-metadata-id-by-name.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';

import { type MetricsService } from 'src/engine/core-modules/metrics/metrics.service';
import { MetricsKeys } from 'src/engine/core-modules/metrics/types/metrics-keys.type';

const EMPTY_COMPANY_ID = '20202020-fffc-4000-8000-000000000001';
const OTHER_EMPTY_COMPANY_ID = '20202020-fffc-4000-8000-000000000002';
const SOFT_DELETED_PEOPLE_COMPANY_ID = '20202020-fffc-4000-8000-000000000003';
const STAFFED_COMPANY_ID = '20202020-fffc-4000-8000-000000000004';
const COMPANY_IDS = [
  EMPTY_COMPANY_ID,
  OTHER_EMPTY_COMPANY_ID,
  SOFT_DELETED_PEOPLE_COMPANY_ID,
  STAFFED_COMPANY_ID,
];

const PERSON_ID = '20202020-eeeb-4000-8000-000000000001';
const SOFT_DELETED_PERSON_ID = '20202020-eeeb-4000-8000-000000000002';

const EMPTY_PAGE_INFO = {
  hasNextPage: false,
  hasPreviousPage: false,
  startCursor: null,
  endCursor: null,
};

const PEOPLE_FIELDS = `
  id
  people {
    totalCount
    pageInfo { hasNextPage hasPreviousPage startCursor endCursor }
    edges { node { id company { id } } }
  }
`;

const findCompanies = ({
  ids,
  gqlFields,
  token,
}: {
  ids: string[];
  gqlFields: string;
  token?: string;
}) =>
  makeGraphqlApiRequest(
    findManyOperationFactory({
      objectMetadataSingularName: 'company',
      objectMetadataPluralName: 'companies',
      gqlFields,
      filter: { id: { in: ids } },
    }),
    token,
  );

const findCompaniesWithHydrationCount = async (
  args: Parameters<typeof findCompanies>[0],
) => {
  const histogram = jest.spyOn(
    getAppProviderByClassName<MetricsService>('MetricsService'),
    'recordHistogram',
  );

  try {
    const response = await findCompanies(args);
    const phases = histogram.mock.calls
      .map(([observation]) => observation)
      .filter(
        ({ key, attributes }) =>
          key === MetricsKeys.RecordQueryPhaseDurationMs &&
          attributes?.channel_type === 'CORE_GQL',
      )
      .map(({ attributes }) => attributes?.phase);

    expect(response.body.errors).toBeUndefined();
    expect(phases).toContain('relation_ids');

    return {
      companyById: Object.fromEntries(
        response.body.data.companies.edges.map(
          ({ node }: { node: { id: string } }) => [node.id, node],
        ),
      ),
      hydrationCount: phases.filter(
        (phase) => phase === 'relation_hydrate_many',
      ).length,
    };
  } finally {
    histogram.mockRestore();
  }
};

describe('Nested one-to-many relation with no related record (e2e)', () => {
  let personFieldDenied: ApiKeyWithObjectRecordGrants;
  let personObjectDenied: ApiKeyWithObjectRecordGrants;

  beforeAll(async () => {
    await makeGraphqlApiRequest(
      createManyOperationFactory({
        objectMetadataSingularName: 'company',
        objectMetadataPluralName: 'companies',
        gqlFields: 'id',
        data: COMPANY_IDS.map((id, index) => ({
          id,
          name: `Empty nested relation company ${index}`,
        })),
      }),
    );
    await makeGraphqlApiRequest(
      createManyOperationFactory({
        objectMetadataSingularName: 'person',
        objectMetadataPluralName: 'people',
        gqlFields: 'id',
        data: [
          { id: PERSON_ID, companyId: STAFFED_COMPANY_ID },
          {
            id: SOFT_DELETED_PERSON_ID,
            companyId: SOFT_DELETED_PEOPLE_COMPANY_ID,
          },
        ],
      }),
    );
    await makeGraphqlApiRequest(
      deleteManyOperationFactory({
        objectMetadataSingularName: 'person',
        objectMetadataPluralName: 'people',
        gqlFields: 'id',
        filter: { id: { eq: SOFT_DELETED_PERSON_ID } },
      }),
    );

    personFieldDenied = await createApiKeyWithFieldPermission({
      objectNameSingular: 'person',
      fieldName: 'intro',
      canReadFieldValue: false,
    });
    personObjectDenied = await createApiKeyWithObjectRecordGrants({
      canReadAllObjectRecords: true,
    });
    await upsertObjectPermissions({
      input: {
        roleId: personObjectDenied.roleId,
        objectPermissions: [
          {
            objectMetadataId: await findObjectMetadataIdByName('person'),
            canReadObjectRecords: false,
          },
        ],
      },
      expectToFail: false,
    });
    await waitForAllJobsToFinish();
  });

  afterAll(async () => {
    await deleteApiKeysWithObjectRecordGrants([
      personFieldDenied,
      personObjectDenied,
    ]);
    await makeGraphqlApiRequest(
      destroyManyOperationFactory({
        objectMetadataSingularName: 'person',
        objectMetadataPluralName: 'people',
        gqlFields: 'id',
        filter: { id: { in: [PERSON_ID, SOFT_DELETED_PERSON_ID] } },
      }),
    );
    await makeGraphqlApiRequest(
      destroyManyOperationFactory({
        objectMetadataSingularName: 'company',
        objectMetadataPluralName: 'companies',
        gqlFields: 'id',
        filter: { id: { in: COMPANY_IDS } },
      }),
    );
    await waitForAllJobsToFinish();
  });

  it('returns empty connections without a hydration query when every parent is empty', async () => {
    const ids = [
      EMPTY_COMPANY_ID,
      OTHER_EMPTY_COMPANY_ID,
      SOFT_DELETED_PEOPLE_COMPANY_ID,
    ];
    const { companyById, hydrationCount } =
      await findCompaniesWithHydrationCount({ ids, gqlFields: PEOPLE_FIELDS });

    expect(companyById).toEqual(
      Object.fromEntries(
        ids.map((id) => [
          id,
          {
            id,
            people: { totalCount: 0, pageInfo: EMPTY_PAGE_INFO, edges: [] },
          },
        ]),
      ),
    );
    expect(hydrationCount).toBe(0);
  });

  it('returns an empty morph relation without a hydration query', async () => {
    const { companyById, hydrationCount } =
      await findCompaniesWithHydrationCount({
        ids: [EMPTY_COMPANY_ID],
        gqlFields: 'id noteTargets { edges { node { id note { id } } } }',
      });

    expect(companyById[EMPTY_COMPANY_ID].noteTargets.edges).toEqual([]);
    expect(hydrationCount).toBe(0);
  });

  it('hydrates once when only some parents have related records', async () => {
    const { companyById, hydrationCount } =
      await findCompaniesWithHydrationCount({
        ids: COMPANY_IDS,
        gqlFields: PEOPLE_FIELDS,
      });

    expect(companyById[STAFFED_COMPANY_ID].people).toMatchObject({
      totalCount: 1,
      edges: [{ node: { id: PERSON_ID, company: { id: STAFFED_COMPANY_ID } } }],
    });
    expect(companyById[EMPTY_COMPANY_ID].people).toEqual({
      totalCount: 0,
      pageInfo: EMPTY_PAGE_INFO,
      edges: [],
    });
    expect(companyById[SOFT_DELETED_PEOPLE_COMPANY_ID].people.edges).toEqual(
      [],
    );
    expect(hydrationCount).toBe(1);
  });

  it('refuses a forbidden field of an empty relation', async () => {
    expectFieldPermissionDeniedResponse({
      api: 'graphql',
      response: await findCompanies({
        ids: [EMPTY_COMPANY_ID],
        gqlFields: 'id people { edges { node { id intro } } }',
        token: personFieldDenied.token,
      }),
      access: 'read',
      objectNameSingular: 'person',
      fieldName: 'intro',
    });
  });

  it('refuses an empty relation to a forbidden object', async () => {
    expectPermissionDeniedResponse({
      api: 'graphql',
      response: await findCompanies({
        ids: [EMPTY_COMPANY_ID],
        gqlFields: 'id people { edges { node { id } } }',
        token: personObjectDenied.token,
      }),
    });
  });
});
