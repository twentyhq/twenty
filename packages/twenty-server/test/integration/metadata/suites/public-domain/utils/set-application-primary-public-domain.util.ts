import { setApplicationPrimaryPublicDomainQueryFactory } from 'test/integration/metadata/suites/public-domain/utils/set-application-primary-public-domain-query-factory.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { type CommonResponseBody } from 'test/integration/metadata/types/common-response-body.type';
import { type PerformMetadataQueryParams } from 'test/integration/metadata/types/perform-metadata-query.type';
import { warnIfErrorButNotExpectedToFail } from 'test/integration/metadata/utils/warn-if-error-but-not-expected-to-fail.util';
import { warnIfNoErrorButExpectedToFail } from 'test/integration/metadata/utils/warn-if-no-error-but-expected-to-fail.util';

import { type PublicDomainDTO } from 'src/engine/core-modules/public-domain/dtos/public-domain.dto';
import { type SetApplicationPrimaryPublicDomainInput } from 'src/engine/core-modules/public-domain/dtos/set-application-primary-public-domain.input';

export const setApplicationPrimaryPublicDomain = async ({
  input,
  gqlFields,
  expectToFail = false,
  token,
}: PerformMetadataQueryParams<SetApplicationPrimaryPublicDomainInput>): CommonResponseBody<{
  setApplicationPrimaryPublicDomain: PublicDomainDTO;
}> => {
  const graphqlOperation = setApplicationPrimaryPublicDomainQueryFactory({
    input,
    gqlFields,
  });

  const response = await makeMetadataApiRequest(graphqlOperation, token);

  if (expectToFail === true) {
    warnIfNoErrorButExpectedToFail({
      response,
      errorMessage:
        'Setting the application primary public domain should have failed but did not',
    });
  }

  if (expectToFail === false) {
    warnIfErrorButNotExpectedToFail({
      response,
      errorMessage:
        'Setting the application primary public domain has failed but should not',
    });
  }

  return { data: response.body.data, errors: response.body.errors };
};
