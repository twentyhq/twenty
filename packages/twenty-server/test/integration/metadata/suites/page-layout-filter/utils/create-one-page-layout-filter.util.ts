import {
  type CreateOnePageLayoutFilterFactoryInput,
  createOnePageLayoutFilterQueryFactory,
} from 'test/integration/metadata/suites/page-layout-filter/utils/create-one-page-layout-filter-query-factory.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { type CommonResponseBody } from 'test/integration/metadata/types/common-response-body.type';
import { type PerformMetadataQueryParams } from 'test/integration/metadata/types/perform-metadata-query.type';
import { warnIfErrorButNotExpectedToFail } from 'test/integration/metadata/utils/warn-if-error-but-not-expected-to-fail.util';
import { warnIfNoErrorButExpectedToFail } from 'test/integration/metadata/utils/warn-if-no-error-but-expected-to-fail.util';

import { type PageLayoutFilterDTO } from 'src/engine/metadata-modules/page-layout-filter/dtos/page-layout-filter.dto';

export const createOnePageLayoutFilter = async ({
  input,
  gqlFields,
  expectToFail = false,
  token,
}: PerformMetadataQueryParams<CreateOnePageLayoutFilterFactoryInput>): CommonResponseBody<{
  createPageLayoutFilter: PageLayoutFilterDTO;
}> => {
  const graphqlOperation = createOnePageLayoutFilterQueryFactory({
    input,
    gqlFields,
  });

  const response = await makeMetadataApiRequest(graphqlOperation, token);

  if (expectToFail === true) {
    warnIfNoErrorButExpectedToFail({
      response,
      errorMessage:
        'Page layout filter creation should have failed but did not',
    });
  }

  if (expectToFail === false) {
    warnIfErrorButNotExpectedToFail({
      response,
      errorMessage: 'Page layout filter creation has failed but should not',
    });
  }

  return { data: response.body.data, errors: response.body.errors };
};
