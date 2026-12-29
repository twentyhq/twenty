import gql from 'graphql-tag';
import { findOneRoleByLabel } from 'test/integration/metadata/suites/role/utils/find-one-role-by-label.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { type RoleManifest } from 'twenty-shared/application';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';

const COMPANY_UNIVERSAL_IDENTIFIER =
  STANDARD_OBJECTS.company.universalIdentifier;

const saveRole = async (role: RoleManifest): Promise<RoleManifest> => {
  const response = await makeMetadataApiRequest({
    query: gql`
      mutation SaveRole($role: RoleManifest!) {
        saveRole(role: $role) {
          manifest
        }
      }
    `,
    variables: { role },
  });

  expect(response.body.errors).toBeUndefined();

  return response.body.data.saveRole.manifest;
};

describe('Admin role record permissions update should succeed', () => {
  let initialAdminRole: RoleManifest;

  beforeAll(async () => {
    const { id } = await findOneRoleByLabel({ label: 'Admin' });
    const response = await makeMetadataApiRequest({
      query: gql`
        query GetRole($id: UUID!) {
          getRole(id: $id) {
            manifest
          }
        }
      `,
      variables: { id },
    });

    initialAdminRole = response.body.data.getRole.manifest;
  });

  afterAll(async () => {
    await saveRole(initialAdminRole);
  });

  it('should let the workspace change role-wide, object and field permissions', async () => {
    const savedAdminRole = await saveRole({
      ...initialAdminRole,
      recordsPermissions: {
        ...initialAdminRole.recordsPermissions,
        canDestroyAllRecords: false,
        objects: [
          ...(initialAdminRole.recordsPermissions?.objects ?? []).filter(
            ({ objectUniversalIdentifier }) =>
              objectUniversalIdentifier !== COMPANY_UNIVERSAL_IDENTIFIER,
          ),
          {
            objectUniversalIdentifier: COMPANY_UNIVERSAL_IDENTIFIER,
            canSoftDeleteAllRecords: false,
            uneditableFields: [
              STANDARD_OBJECTS.company.fields.domainName.universalIdentifier,
            ],
          },
        ],
      },
    });

    expect(savedAdminRole.recordsPermissions?.canDestroyAllRecords).toBe(false);
    expect(
      savedAdminRole.recordsPermissions?.objects?.find(
        ({ objectUniversalIdentifier }) =>
          objectUniversalIdentifier === COMPANY_UNIVERSAL_IDENTIFIER,
      ),
    ).toMatchObject({
      canSoftDeleteAllRecords: false,
      uneditableFields: [
        STANDARD_OBJECTS.company.fields.domainName.universalIdentifier,
      ],
    });
  });
});
