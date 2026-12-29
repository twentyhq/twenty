import gql from 'graphql-tag';
import { type RoleManifest } from 'twenty-shared/application';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { type CommonResponseBody } from 'test/integration/metadata/types/common-response-body.type';
import { type PerformMetadataQueryParams } from 'test/integration/metadata/types/perform-metadata-query.type';
import { warnIfErrorButNotExpectedToFail } from 'test/integration/metadata/utils/warn-if-error-but-not-expected-to-fail.util';
import { warnIfNoErrorButExpectedToFail } from 'test/integration/metadata/utils/warn-if-no-error-but-expected-to-fail.util';

import { type RoleDTO } from 'src/engine/metadata-modules/role/dtos/role.dto';

const DEFAULT_SAVE_ROLE_GQL_FIELDS = `
  id
  universalIdentifier
  label
  canUpdateAllSettings
  canReadAllObjectRecords
  canUpdateAllObjectRecords
  permissionFlags {
    flag
  }
  objectPermissions {
    objectMetadataId
    canReadObjectRecords
    canUpdateObjectRecords
  }
  fieldPermissions {
    fieldMetadataId
    canReadFieldValue
    canUpdateFieldValue
  }
`;

export const saveRole = async ({
  input,
  gqlFields = DEFAULT_SAVE_ROLE_GQL_FIELDS,
  expectToFail,
  token,
}: PerformMetadataQueryParams<Partial<RoleManifest>>): CommonResponseBody<{
  saveRole: RoleDTO & { manifest: RoleManifest };
}> => {
  const response = await makeMetadataApiRequest(
    {
      query: gql`
      mutation SaveRole($role: RoleManifest!) {
        saveRole(role: $role) {
          ${gqlFields}
        }
      }
    `,
      variables: { role: input },
    },
    token,
  );

  if (expectToFail === true) {
    warnIfNoErrorButExpectedToFail({
      response,
      errorMessage: 'Role save should have failed but did not',
    });
  }

  if (expectToFail === false) {
    warnIfErrorButNotExpectedToFail({
      response,
      errorMessage: 'Role save has failed but should not',
    });
  }

  return { data: response.body.data, errors: response.body.errors };
};
