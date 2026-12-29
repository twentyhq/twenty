import gql from 'graphql-tag';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { type CommonResponseBody } from 'test/integration/metadata/types/common-response-body.type';
import { warnIfErrorButNotExpectedToFail } from 'test/integration/metadata/utils/warn-if-error-but-not-expected-to-fail.util';
import { warnIfNoErrorButExpectedToFail } from 'test/integration/metadata/utils/warn-if-no-error-but-expected-to-fail.util';
import { type RecordsPermissions } from 'twenty-shared/application';

import { type OAuthClientRecordsLimit } from 'src/engine/core-modules/application/application-grant-role/types/oauth-client-records-limit.type';

export const saveOAuthClientRecordsLimit = async ({
  applicationId,
  recordsPermissions,
  objects = [],
  expectToFail = false,
  token,
}: {
  applicationId: string;
  recordsPermissions: RecordsPermissions;
  objects?: OAuthClientRecordsLimit['objects'];
  expectToFail?: boolean;
  token?: string;
}): CommonResponseBody<{
  saveOAuthClientRecordsLimit: {
    oAuthClientRecordsLimit: OAuthClientRecordsLimit | null;
  };
}> => {
  const response = await makeMetadataApiRequest(
    {
      query: gql`
        mutation SaveOAuthClientRecordsLimit(
          $input: SaveOAuthClientRecordsLimitInput!
        ) {
          saveOAuthClientRecordsLimit(input: $input) {
            id
            oAuthClientRecordsLimit {
              canReadAllRecords
              canCreateAllRecords
              canUpdateAllRecords
              canSoftDeleteAllRecords
              canDestroyAllRecords
              objects {
                objectUniversalIdentifier
                canReadAllRecords
                canCreateAllRecords
                canUpdateAllRecords
                canSoftDeleteAllRecords
                canDestroyAllRecords
              }
            }
          }
        }
      `,
      variables: { input: { applicationId, ...recordsPermissions, objects } },
    },
    token,
  );

  if (expectToFail) {
    warnIfNoErrorButExpectedToFail({
      response,
      errorMessage: 'Saving the limit should have failed but did not',
    });
  } else {
    warnIfErrorButNotExpectedToFail({
      response,
      errorMessage: 'Saving the limit has failed but should not',
    });
  }

  return { data: response.body.data, errors: response.body.errors };
};
