import gql from 'graphql-tag';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { isDefined } from 'twenty-shared/utils';

import { type ObjectPermissionInput } from 'src/engine/metadata-modules/object-permission/dtos/upsert-object-permissions.input';
import { type UpdateRolePayload } from 'src/engine/metadata-modules/role/dtos/update-role.input';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

type GraphqlError = {
  message: string;
  extensions?: {
    code?: string;
    subCode?: string;
    errors?: Record<string, { errors?: { code?: string }[] }[] | undefined>;
  };
};

export type GrantObjectPermissionRow = {
  objectMetadataId: string;
  canReadObjectRecords: boolean | null;
  canCreateObjectRecords: boolean | null;
  canUpdateObjectRecords: boolean | null;
  canSoftDeleteObjectRecords: boolean | null;
  canDestroyObjectRecords: boolean | null;
};

export const findObjectMetadataIdByNameSingular = async (
  nameSingular: string,
): Promise<string> => {
  const [row] = await globalThis.testDataSource.query(
    `SELECT id FROM core."objectMetadata"
     WHERE "nameSingular" = $1 AND "workspaceId" = $2`,
    [nameSingular, SEED_APPLE_WORKSPACE_ID],
  );

  if (!isDefined(row)) {
    throw new Error(`Object ${nameSingular} not found`);
  }

  return row.id;
};

export const findGrantObjectPermissionRows = async (
  roleId: string,
): Promise<GrantObjectPermissionRow[]> =>
  globalThis.testDataSource.query(
    `SELECT "objectMetadataId", "canReadObjectRecords", "canCreateObjectRecords",
            "canUpdateObjectRecords", "canSoftDeleteObjectRecords", "canDestroyObjectRecords"
     FROM core."objectPermission" WHERE "roleId" = $1`,
    [roleId],
  );

// The role API replaces the role's whole object list, so the existing rows are sent back unchanged
export const upsertGrantObjectPermissions = async ({
  roleId,
  objectPermissions,
  token,
}: {
  roleId: string;
  objectPermissions: ObjectPermissionInput[];
  token?: string;
}): Promise<{ errors?: GraphqlError[] }> => {
  const existingObjectMetadataIds = (
    await findGrantObjectPermissionRows(roleId)
  ).map(({ objectMetadataId }) => objectMetadataId);

  const changedObjectMetadataIds = new Set(
    objectPermissions.map(({ objectMetadataId }) => objectMetadataId),
  );

  const response = await makeMetadataApiRequest(
    {
      query: gql`
        mutation UpsertObjectPermissions(
          $upsertObjectPermissionsInput: UpsertObjectPermissionsInput!
        ) {
          upsertObjectPermissions(
            upsertObjectPermissionsInput: $upsertObjectPermissionsInput
          ) {
            objectMetadataId
          }
        }
      `,
      variables: {
        upsertObjectPermissionsInput: {
          roleId,
          objectPermissions: [
            ...existingObjectMetadataIds
              .filter(
                (objectMetadataId) =>
                  !changedObjectMetadataIds.has(objectMetadataId),
              )
              .map((objectMetadataId) => ({ objectMetadataId })),
            ...objectPermissions,
          ],
        },
      },
    },
    token,
  );

  return { errors: response.body.errors };
};

export const removeGrantObjectPermission = async ({
  roleId,
  objectMetadataId,
}: {
  roleId: string;
  objectMetadataId: string;
}): Promise<{ errors?: GraphqlError[] }> => {
  const remainingObjectMetadataIds = (
    await findGrantObjectPermissionRows(roleId)
  )
    .map((row) => row.objectMetadataId)
    .filter((rowObjectMetadataId) => rowObjectMetadataId !== objectMetadataId);

  const response = await makeMetadataApiRequest({
    query: gql`
      mutation UpsertObjectPermissions(
        $upsertObjectPermissionsInput: UpsertObjectPermissionsInput!
      ) {
        upsertObjectPermissions(
          upsertObjectPermissionsInput: $upsertObjectPermissionsInput
        ) {
          objectMetadataId
        }
      }
    `,
    variables: {
      upsertObjectPermissionsInput: {
        roleId,
        objectPermissions: remainingObjectMetadataIds.map(
          (remainingObjectMetadataId) => ({
            objectMetadataId: remainingObjectMetadataId,
          }),
        ),
      },
    },
  });

  return { errors: response.body.errors };
};

export const updateGrantRole = async ({
  roleId,
  update,
  token,
}: {
  roleId: string;
  update: UpdateRolePayload;
  token?: string;
}): Promise<{ errors?: GraphqlError[] }> => {
  const response = await makeMetadataApiRequest(
    {
      query: gql`
        mutation UpdateOneRole($updateRoleInput: UpdateRoleInput!) {
          updateOneRole(updateRoleInput: $updateRoleInput) {
            id
          }
        }
      `,
      variables: { updateRoleInput: { id: roleId, update } },
    },
    token,
  );

  return { errors: response.body.errors };
};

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
