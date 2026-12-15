import gql from 'graphql-tag';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { type CommonResponseBody } from 'test/integration/metadata/types/common-response-body.type';
import { warnIfErrorButNotExpectedToFail } from 'test/integration/metadata/utils/warn-if-error-but-not-expected-to-fail.util';
import { warnIfNoErrorButExpectedToFail } from 'test/integration/metadata/utils/warn-if-no-error-but-expected-to-fail.util';

export const approveApplicationPendingPermissions = async ({
  applicationId,
  applicationVersion,
  expectToFail = false,
  token,
}: {
  applicationId: string;
  applicationVersion: string;
  expectToFail?: boolean;
  token?: string;
}): CommonResponseBody<{
  approveApplicationPendingPermissions: { id: string };
}> => {
  const response = await makeMetadataApiRequest(
    {
      query: gql`
        mutation ApproveApplicationPendingPermissions(
          $applicationId: UUID!
          $applicationVersion: String!
        ) {
          approveApplicationPendingPermissions(
            applicationId: $applicationId
            applicationVersion: $applicationVersion
          ) {
            id
          }
        }
      `,
      variables: { applicationId, applicationVersion },
    },
    token,
  );

  if (expectToFail === true) {
    warnIfNoErrorButExpectedToFail({
      response,
      errorMessage:
        'Approving pending permissions should have failed but did not',
    });
  }

  if (expectToFail === false) {
    warnIfErrorButNotExpectedToFail({
      response,
      errorMessage: 'Approving pending permissions has failed but should not',
    });
  }

  return { data: response.body.data, errors: response.body.errors };
};
