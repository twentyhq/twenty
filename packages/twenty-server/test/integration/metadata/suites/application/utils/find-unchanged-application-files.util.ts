import { findUnchangedApplicationFilesQueryFactory } from 'test/integration/metadata/suites/application/utils/find-unchanged-application-files-query-factory.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { type CommonResponseBody } from 'test/integration/metadata/types/common-response-body.type';
import { warnIfErrorButNotExpectedToFail } from 'test/integration/metadata/utils/warn-if-error-but-not-expected-to-fail.util';
import { warnIfNoErrorButExpectedToFail } from 'test/integration/metadata/utils/warn-if-no-error-but-expected-to-fail.util';

export const findUnchangedApplicationFiles = async ({
  applicationUniversalIdentifier,
  files,
  expectToFail = false,
  token,
}: {
  applicationUniversalIdentifier: string;
  files: { fileFolder: string; filePath: string; sha256: string }[];
  expectToFail?: boolean;
  token?: string;
}): CommonResponseBody<{
  findUnchangedApplicationFiles: { fileFolder: string; filePath: string }[];
}> => {
  const graphqlOperation = findUnchangedApplicationFilesQueryFactory({
    applicationUniversalIdentifier,
    files,
  });

  const response = await makeMetadataApiRequest(graphqlOperation, token);

  if (expectToFail === true) {
    warnIfNoErrorButExpectedToFail({
      response,
      errorMessage:
        'Find unchanged application files should have failed but did not',
    });
  }

  if (expectToFail === false) {
    warnIfErrorButNotExpectedToFail({
      response,
      errorMessage:
        'Find unchanged application files has failed but should not',
    });
  }

  return { data: response.body.data, errors: response.body.errors };
};
