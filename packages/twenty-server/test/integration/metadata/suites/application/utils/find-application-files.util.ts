import { findApplicationFilesQueryFactory } from 'test/integration/metadata/suites/application/utils/find-application-files-query-factory.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { type CommonResponseBody } from 'test/integration/metadata/types/common-response-body.type';
import { warnIfErrorButNotExpectedToFail } from 'test/integration/metadata/utils/warn-if-error-but-not-expected-to-fail.util';
import { warnIfNoErrorButExpectedToFail } from 'test/integration/metadata/utils/warn-if-no-error-but-expected-to-fail.util';

export const findApplicationFiles = async ({
  applicationUniversalIdentifier,
  expectToFail = false,
  token,
}: {
  applicationUniversalIdentifier: string;
  expectToFail?: boolean;
  token?: string;
}): CommonResponseBody<{
  findApplicationFiles: {
    fileFolder: string;
    path: string;
    crc64Nvme: string | null;
  }[];
}> => {
  const graphqlOperation = findApplicationFilesQueryFactory({
    applicationUniversalIdentifier,
  });

  const response = await makeMetadataApiRequest(graphqlOperation, token);

  if (expectToFail === true) {
    warnIfNoErrorButExpectedToFail({
      response,
      errorMessage: 'Find application files should have failed but did not',
    });
  }

  if (expectToFail === false) {
    warnIfErrorButNotExpectedToFail({
      response,
      errorMessage: 'Find application files has failed but should not',
    });
  }

  return { data: response.body.data, errors: response.body.errors };
};
