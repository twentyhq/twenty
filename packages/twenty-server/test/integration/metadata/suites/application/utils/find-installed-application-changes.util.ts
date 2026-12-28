import {
  type FindInstalledApplicationChangesFactoryInput,
  findInstalledApplicationChangesQueryFactory,
} from 'test/integration/metadata/suites/application/utils/find-installed-application-changes-query-factory.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { type CommonResponseBody } from 'test/integration/metadata/types/common-response-body.type';
import { type PerformMetadataQueryParams } from 'test/integration/metadata/types/perform-metadata-query.type';
import { warnIfErrorButNotExpectedToFail } from 'test/integration/metadata/utils/warn-if-error-but-not-expected-to-fail.util';
import { warnIfNoErrorButExpectedToFail } from 'test/integration/metadata/utils/warn-if-no-error-but-expected-to-fail.util';

import { type InstalledApplicationChangeDTO } from 'src/engine/core-modules/application/application-development/dtos/installed-application-change.dto';

export const findInstalledApplicationChanges = async ({
  input,
  gqlFields,
  expectToFail = false,
  token,
}: PerformMetadataQueryParams<FindInstalledApplicationChangesFactoryInput>): CommonResponseBody<{
  findInstalledApplicationChanges: InstalledApplicationChangeDTO[];
}> => {
  const graphqlOperation = findInstalledApplicationChangesQueryFactory({
    input,
    gqlFields,
  });

  const response = await makeMetadataApiRequest(graphqlOperation, token);

  if (expectToFail === true) {
    warnIfNoErrorButExpectedToFail({
      response,
      errorMessage:
        'Finding installed application changes should have failed but did not',
    });
  }

  if (expectToFail === false) {
    warnIfErrorButNotExpectedToFail({
      response,
      errorMessage:
        'Finding installed application changes has failed but should not',
    });
  }

  return { data: response.body.data, errors: response.body.errors };
};
