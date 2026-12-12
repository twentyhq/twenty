import { randomUUID } from 'node:crypto';

import gql from 'graphql-tag';
import { createOneOperationFactory } from 'test/integration/graphql/utils/create-one-operation-factory.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { searchFactory } from 'test/integration/graphql/utils/search-factory.util';
import { createApiKeyWithFieldPermission } from 'test/integration/permissions/utils/create-api-key-with-field-permission.util';
import {
  type ApiKeyWithObjectRecordGrants,
  createApiKeyWithObjectRecordGrants,
} from 'test/integration/permissions/utils/create-api-key-with-object-record-grants.util';
import { deleteApiKeysWithObjectRecordGrants } from 'test/integration/permissions/utils/delete-api-keys-with-object-record-grants.util';
import { expectFieldPermissionDeniedResponse } from 'test/integration/permissions/utils/expect-field-permission-denied-response.util';
import { makeRestApiRequest } from 'test/integration/rest/utils/make-rest-api-request.util';
import { destroyPersonRecordsByFirstName } from 'test/integration/utils/destroy-person-records-by-first-name.util';

const FIRST_NAME = 'Quillonvector';
const HIDDEN_EMAIL = 'quillon.hidden@vector-oracle.dev';

const searchPersonIds = async ({
  token,
  searchInput,
}: {
  token: string;
  searchInput: string;
}): Promise<string[]> => {
  const response = await makeGraphqlApiRequest(
    searchFactory({
      searchInput,
      includedObjectNameSingulars: ['person'],
      limit: 50,
    }),
    token,
  );

  expect(response.body.errors).toBeUndefined();

  return response.body.data.search.edges.map(
    (edge: { node: { recordId: string } }) => edge.node.recordId,
  );
};

describe('search vector of a person whose emails the role cannot read', () => {
  const personId = randomUUID();
  let emailsReadRestricted: ApiKeyWithObjectRecordGrants;
  let unrestricted: ApiKeyWithObjectRecordGrants;

  beforeAll(async () => {
    const createPersonResponse = await makeGraphqlApiRequest(
      createOneOperationFactory({
        objectMetadataSingularName: 'person',
        gqlFields: 'id',
        data: {
          id: personId,
          name: { firstName: FIRST_NAME },
          emails: { primaryEmail: HIDDEN_EMAIL },
        },
      }),
    );

    expect(createPersonResponse.body.errors).toBeUndefined();

    [emailsReadRestricted, unrestricted] = await Promise.all([
      createApiKeyWithFieldPermission({
        objectNameSingular: 'person',
        fieldName: 'emails',
        canReadFieldValue: false,
      }),
      createApiKeyWithObjectRecordGrants({
        canReadAllObjectRecords: true,
        canUpdateAllObjectRecords: false,
        canSoftDeleteAllObjectRecords: false,
        canDestroyAllObjectRecords: false,
      }),
    ]);
  });

  afterAll(async () => {
    await Promise.all([
      deleteApiKeysWithObjectRecordGrants([emailsReadRestricted, unrestricted]),
      destroyPersonRecordsByFirstName(FIRST_NAME),
    ]);
  });

  it('finds the person by email when the role can read emails', async () => {
    expect(
      await searchPersonIds({
        token: unrestricted.token,
        searchInput: HIDDEN_EMAIL,
      }),
    ).toContain(personId);
  });

  it('does not match the hidden email in global search', async () => {
    expect(
      await searchPersonIds({
        token: emailsReadRestricted.token,
        searchInput: HIDDEN_EMAIL,
      }),
    ).not.toContain(personId);
  });

  it('still finds the person by a readable field', async () => {
    expect(
      await searchPersonIds({
        token: emailsReadRestricted.token,
        searchInput: FIRST_NAME,
      }),
    ).toContain(personId);
  });

  it('denies selecting the search vector over GraphQL', async () => {
    const response = await makeGraphqlApiRequest(
      {
        query: gql`
          query People($filter: PersonFilterInput) {
            people(filter: $filter) {
              edges {
                node {
                  id
                  searchVector
                }
              }
            }
          }
        `,
        variables: { filter: { id: { eq: personId } } },
      },
      emailsReadRestricted.token,
    );

    expectFieldPermissionDeniedResponse({
      api: 'graphql',
      response,
      access: 'read',
      objectNameSingular: 'person',
      fieldName: 'searchVector',
    });
  });

  it('leaves the search vector out of REST responses', async () => {
    const response = await makeRestApiRequest({
      method: 'get',
      path: `/people/${personId}`,
      bearer: emailsReadRestricted.token,
    });

    expect(response.status).toBe(200);
    expect(response.body.data.person.id).toBe(personId);
    expect(response.body.data.person).not.toHaveProperty('searchVector');
    expect(response.body.data.person).not.toHaveProperty('emails');
  });
});
