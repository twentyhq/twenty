import gql from 'graphql-tag';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { type CommonResponseBody } from 'test/integration/metadata/types/common-response-body.type';
import { warnIfErrorButNotExpectedToFail } from 'test/integration/metadata/utils/warn-if-error-but-not-expected-to-fail.util';
import { warnIfNoErrorButExpectedToFail } from 'test/integration/metadata/utils/warn-if-no-error-but-expected-to-fail.util';

type GetCurrentUserCanDeleteAccountUtilArgs = {
  accessToken: string;
  expectToFail?: boolean;
};

export const getCurrentUserCanDeleteAccount = async ({
  accessToken,
  expectToFail,
}: GetCurrentUserCanDeleteAccountUtilArgs): CommonResponseBody<{
  currentUser: { id: string; canDeleteAccount: boolean };
}> => {
  const query = gql`
    query CurrentUserCanDeleteAccount {
      currentUser {
        id
        canDeleteAccount
      }
    }
  `;

  const response = await makeMetadataApiRequest(
    { query, variables: {} },
    accessToken,
  );

  if (expectToFail === true) {
    warnIfNoErrorButExpectedToFail({
      response,
      errorMessage: 'Current user query should have failed but did not',
    });
  }

  if (expectToFail === false) {
    warnIfErrorButNotExpectedToFail({
      response,
      errorMessage: 'Current user query has failed but should not',
    });
  }

  return { data: response.body.data, errors: response.body.errors };
};
