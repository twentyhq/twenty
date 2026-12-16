import { deletePublicDomainQueryFactory } from 'test/integration/metadata/suites/public-domain/utils/delete-public-domain-query-factory.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { type CommonResponseBody } from 'test/integration/metadata/types/common-response-body.type';
import { type PerformMetadataQueryParams } from 'test/integration/metadata/types/perform-metadata-query.type';
import { warnIfErrorButNotExpectedToFail } from 'test/integration/metadata/utils/warn-if-error-but-not-expected-to-fail.util';
import { warnIfNoErrorButExpectedToFail } from 'test/integration/metadata/utils/warn-if-no-error-but-expected-to-fail.util';

import { type PublicDomainInput } from 'src/engine/core-modules/public-domain/dtos/public-domain.input';

export const deletePublicDomain = async ({
  input,
  expectToFail = false,
  token,
}: PerformMetadataQueryParams<PublicDomainInput>): CommonResponseBody<{
  deletePublicDomain: boolean;
}> => {
  const graphqlOperation = deletePublicDomainQueryFactory({ input });

  const response = await makeMetadataApiRequest(graphqlOperation, token);

  if (expectToFail === true) {
    warnIfNoErrorButExpectedToFail({
      response,
      errorMessage: 'Public domain deletion should have failed but did not',
    });
  }

  if (expectToFail === false) {
    warnIfErrorButNotExpectedToFail({
      response,
      errorMessage: 'Public domain deletion has failed but should not',
    });
  }

  return { data: response.body.data, errors: response.body.errors };
};
