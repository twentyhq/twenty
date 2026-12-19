import { randomUUID } from 'crypto';

import { default as request } from 'supertest';
import { PERSON_GQL_FIELDS } from 'test/integration/constants/person-gql-fields.constant';
import { createCustomRoleWithObjectPermissions } from 'test/integration/graphql/utils/create-custom-role-with-object-permissions.util';
import { createOneOperationFactory } from 'test/integration/graphql/utils/create-one-operation-factory.util';
import { deleteRole } from 'test/integration/graphql/utils/delete-one-role.util';
import { findManyOperationFactory } from 'test/integration/graphql/utils/find-many-operation-factory.util';
import { findOneOperationFactory } from 'test/integration/graphql/utils/find-one-operation-factory.util';
import { makeGraphqlApiRequestWithGuestRole } from 'test/integration/graphql/utils/make-graphql-api-request-with-guest-role.util';
import { makeGraphqlApiRequestWithMemberRole as makeGraphqlApiRequestWithJony } from 'test/integration/graphql/utils/make-graphql-api-request-with-member-role.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { updateWorkspaceMemberRole } from 'test/integration/graphql/utils/update-workspace-member-role.util';
import { deleteRecordsByIds } from 'test/integration/utils/delete-records-by-ids';

import { ErrorCode } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';
import { PermissionsExceptionMessage } from 'src/engine/permissions/permissions.exception';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const client = request(`http://localhost:${APP_PORT}`);

describe('permissionsOnRelations', () => {
  let originalMemberRoleId: string;
  let customRoleId: string;
  let generatedPersonIds: string[] = [];
  let generatedCompanyIds: string[] = [];
  const personId = randomUUID();

  beforeAll(async () => {
    const getRolesQuery = {
      query: `
        query GetRoles {
          getRoles {
            id
            label
          }
        }
      `,
    };

    const rolesResponse = await client
      .post('/metadata')
      .set('Authorization', `Bearer ${APPLE_JANE_ADMIN_ACCESS_TOKEN}`)
      .send(getRolesQuery);

    originalMemberRoleId = rolesResponse.body.data.getRoles.find(
      (role: any) => role.label === 'Member',
    ).id;

    const companyId = randomUUID();
    const graphqlOperationForCompanyCreation = createOneOperationFactory({
      objectMetadataSingularName: 'company',
      gqlFields: `
          name
        `,
      data: {
        id: companyId,
        name: 'Twenty',
      },
    });

    await makeGraphqlApiRequest(graphqlOperationForCompanyCreation);

    const graphqlOperationForPersonCreation = createOneOperationFactory({
      objectMetadataSingularName: 'person',
      gqlFields: PERSON_GQL_FIELDS,
      data: {
        id: personId,
        name: {
          firstName: 'Marie',
        },
        jobTitle: 'Paris',
        companyId,
      },
    });

    await makeGraphqlApiRequest(graphqlOperationForPersonCreation);
  });

  afterAll(async () => {
    const restoreMemberRoleQuery = {
      query: `
          mutation UpdateWorkspaceMemberRole {
            updateWorkspaceMemberRole(
              workspaceMemberId: "${WORKSPACE_MEMBER_DATA_SEED_IDS.JONY}"
              roleId: "${originalMemberRoleId}"
            ) {
              id
            }
          }
        `,
    };

    await client
      .post('/metadata')
      .set('Authorization', `Bearer ${APPLE_JANE_ADMIN_ACCESS_TOKEN}`)
      .send(restoreMemberRoleQuery);
  });

  afterEach(async () => {
    await deleteRecordsByIds('person', generatedPersonIds);
    await deleteRecordsByIds('company', generatedCompanyIds);
    generatedPersonIds = [];
    generatedCompanyIds = [];
    await deleteRole(client, customRoleId);
  });

  it('should throw permission error when querying person with company relation without company read permission', async () => {
    const { roleId } = await createCustomRoleWithObjectPermissions({
      label: 'PersonOnlyRole',
      canReadPerson: true,
      canReadCompany: false,
    });

    customRoleId = roleId;

    await updateWorkspaceMemberRole({
      client,
      roleId: customRoleId,
      workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
    });

    const graphqlOperation = findManyOperationFactory({
      objectMetadataSingularName: 'person',
      objectMetadataPluralName: 'people',
      gqlFields: `
          id
          jobTitle
          company {
            id
            name
          }
        `,
    });

    const response = await makeGraphqlApiRequestWithJony(graphqlOperation);

    expect(response.body.errors[0].message).toBe(
      PermissionsExceptionMessage.PERMISSION_DENIED,
    );
    expect(response.body.errors[0].extensions.code).toBe(ErrorCode.FORBIDDEN);
  });

  it('should successfully query person with company relation when having both permissions', async () => {
    const { roleId } = await createCustomRoleWithObjectPermissions({
      label: 'PersonAndCompanyRole',
      canReadPerson: true,
      canReadCompany: true,
    });

    customRoleId = roleId;

    await updateWorkspaceMemberRole({
      client,
      roleId: customRoleId,
      workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
    });

    const graphqlOperation = findManyOperationFactory({
      objectMetadataSingularName: 'person',
      objectMetadataPluralName: 'people',
      gqlFields: `
          id
          jobTitle
          company {
            id
            name
          }
        `,
    });

    const response = await makeGraphqlApiRequestWithJony(graphqlOperation);

    expect(response.body.data).toBeDefined();
    expect(response.body.data.people).toBeDefined();
    const person = response.body.data.people.edges[0].node;

    expect(person.company).toBeDefined();
    expect(response.body.error).toBeUndefined();
  });

  it('should return an empty nested relation when no record of its target object is accessible', async () => {
    const response = await makeGraphqlApiRequestWithGuestRole(
      findManyOperationFactory({
        objectMetadataSingularName: 'company',
        objectMetadataPluralName: 'companies',
        gqlFields: `
          id
          inboxThreadTargets {
            edges {
              node {
                id
              }
            }
          }
        `,
        first: 1,
      }),
    );

    expect(response.body.errors).toBeUndefined();
    expect(response.body.data.companies.edges).toHaveLength(1);
    expect(
      response.body.data.companies.edges[0].node.inboxThreadTargets.edges,
    ).toStrictEqual([]);
  });

  it('should reject a nested create when the target object is not writable', async () => {
    const { roleId } = await createCustomRoleWithObjectPermissions({
      label: 'WritablePersonReadOnlyCompanyRole',
      canReadPerson: true,
      canUpdatePerson: true,
      canReadCompany: true,
      canUpdateCompany: false,
      hasAllObjectRecordsReadPermission: false,
    });

    customRoleId = roleId;

    await updateWorkspaceMemberRole({
      client,
      roleId: customRoleId,
      workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
    });

    const nestedPersonId = randomUUID();
    const nestedCompanyId = randomUUID();

    generatedPersonIds.push(nestedPersonId);
    generatedCompanyIds.push(nestedCompanyId);

    const response = await makeGraphqlApiRequestWithJony(
      createOneOperationFactory({
        objectMetadataSingularName: 'person',
        gqlFields: 'id company { id }',
        data: {
          id: nestedPersonId,
          company: {
            create: {
              id: nestedCompanyId,
              name: 'Forbidden nested company',
            },
          },
        },
      }),
    );

    expect(response.body.data).toStrictEqual({ createPerson: null });
    expect(response.body.errors?.[0]).toMatchObject({
      message: PermissionsExceptionMessage.PERMISSION_DENIED,
      extensions: { code: ErrorCode.FORBIDDEN },
    });

    const [personResponse, companyResponse] = await Promise.all([
      makeGraphqlApiRequest(
        findOneOperationFactory({
          objectMetadataSingularName: 'person',
          gqlFields: 'id',
          filter: { id: { eq: nestedPersonId } },
        }),
      ),
      makeGraphqlApiRequest(
        findOneOperationFactory({
          objectMetadataSingularName: 'company',
          gqlFields: 'id',
          filter: { id: { eq: nestedCompanyId } },
        }),
      ),
    ]);

    expect(personResponse.body.data.person).toBeNull();
    expect(companyResponse.body.data.company).toBeNull();
  });

  it('nested relations - should throw permission error when querying nested opportunity relation without opportunity read permission', async () => {
    const { roleId } = await createCustomRoleWithObjectPermissions({
      label: 'PersonCompanyOnlyRole',
      canReadPerson: true,
      canReadCompany: true,
      canReadOpportunities: false,
    });

    customRoleId = roleId;

    await updateWorkspaceMemberRole({
      client,
      roleId: customRoleId,
      workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
    });

    const graphqlOperation = findOneOperationFactory({
      objectMetadataSingularName: 'person',
      gqlFields: `
          id
          jobTitle
          company {
            id
            name
            opportunities {
              edges {
                node {
                  name
                }
              }
            }
          }
        `,
      filter: {
        id: {
          eq: personId,
        },
      },
    });

    const response = await makeGraphqlApiRequestWithJony(graphqlOperation);

    expect(response.body.errors).toBeDefined();
    expect(response.body.errors[0].message).toBe(
      PermissionsExceptionMessage.PERMISSION_DENIED,
    );
    expect(response.body.errors[0].extensions.code).toBe(ErrorCode.FORBIDDEN);
  });
});
