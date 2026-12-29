import gql from 'graphql-tag';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import {
  type ObjectRecordsPermissionsManifest,
  type RoleManifest,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

type GraphqlError = {
  message: string;
  extensions?: {
    code?: string;
    subCode?: string;
    errors?: Record<string, { errors?: { code?: string }[] }[] | undefined>;
  };
};

export const findRoleManifest = async (
  roleId: string,
): Promise<RoleManifest> => {
  const response = await makeMetadataApiRequest({
    query: gql`
      query GetRole($id: UUID!) {
        getRole(id: $id) {
          manifest
        }
      }
    `,
    variables: { id: roleId },
  });

  return response.body.data.getRole.manifest;
};

export const saveRoleManifest = async (
  role: RoleManifest,
): Promise<{ errors?: GraphqlError[] }> => {
  const response = await makeMetadataApiRequest({
    query: gql`
      mutation SaveRole($role: RoleManifest!) {
        saveRole(role: $role) {
          id
        }
      }
    `,
    variables: { role },
  });

  return { errors: response.body.errors };
};

export const withObjectRecordsPermissions = (
  role: RoleManifest,
  objectRecordsPermissions: ObjectRecordsPermissionsManifest,
): RoleManifest => ({
  ...role,
  recordsPermissions: {
    ...role.recordsPermissions,
    objects: [
      ...(role.recordsPermissions?.objects ?? []).filter(
        ({ objectUniversalIdentifier }) =>
          objectUniversalIdentifier !==
          objectRecordsPermissions.objectUniversalIdentifier,
      ),
      objectRecordsPermissions,
    ],
  },
});

export const findValidationErrorCodes = (
  errors: GraphqlError[] | undefined,
): string[] =>
  (errors ?? []).flatMap((error) => [
    ...(isDefined(error.extensions?.code) ? [error.extensions.code] : []),
    ...(isDefined(error.extensions?.subCode) ? [error.extensions.subCode] : []),
    ...Object.values(error.extensions?.errors ?? {}).flatMap(
      (entityErrors) =>
        entityErrors?.flatMap(
          (entityError) =>
            entityError.errors?.flatMap(({ code }) =>
              isDefined(code) ? [code] : [],
            ) ?? [],
        ) ?? [],
    ),
  ]);
