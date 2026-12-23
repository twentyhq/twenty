import {
  type UpdateMessageFolderFactoryInput,
  updateMessageFolderQueryFactory,
} from 'test/integration/graphql/suites/user-session/utils/update-message-folder-query-factory.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { type CommonResponseBody } from 'test/integration/metadata/types/common-response-body.type';
import { type PerformMetadataQueryParams } from 'test/integration/metadata/types/perform-metadata-query.type';
import { warnIfErrorButNotExpectedToFail } from 'test/integration/metadata/utils/warn-if-error-but-not-expected-to-fail.util';
import { warnIfNoErrorButExpectedToFail } from 'test/integration/metadata/utils/warn-if-no-error-but-expected-to-fail.util';

export const updateMessageFolder = async ({
  input,
  expectToFail = false,
  token,
}: PerformMetadataQueryParams<UpdateMessageFolderFactoryInput>): CommonResponseBody<{
  updateMessageFolder: { id: string };
}> => {
  const response = await makeMetadataApiRequest(
    updateMessageFolderQueryFactory({ input }),
    token,
  );

  if (expectToFail === true) {
    warnIfNoErrorButExpectedToFail({
      response,
      errorMessage:
        'Updating the message folder should have failed but did not',
    });
  }

  if (expectToFail === false) {
    warnIfErrorButNotExpectedToFail({
      response,
      errorMessage: 'Updating the message folder has failed but should not',
    });
  }

  return { data: response.body.data, errors: response.body.errors };
};
