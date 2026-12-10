import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { updateViewFilterGroupQueryFactory } from 'test/integration/metadata/suites/view-filter-group/utils/update-view-filter-group-query-factory.util';
import { type CommonResponseBody } from 'test/integration/metadata/types/common-response-body.type';
import { type PerformMetadataQueryParams } from 'test/integration/metadata/types/perform-metadata-query.type';
import { warnIfErrorButNotExpectedToFail } from 'test/integration/metadata/utils/warn-if-error-but-not-expected-to-fail.util';
import { warnIfNoErrorButExpectedToFail } from 'test/integration/metadata/utils/warn-if-no-error-but-expected-to-fail.util';

import { type UpdateViewFilterGroupInput } from 'src/engine/metadata-modules/view-filter-group/dtos/inputs/update-view-filter-group.input';
import { type ViewFilterGroupDTO } from 'src/engine/metadata-modules/view-filter-group/dtos/view-filter-group.dto';

export const updateOneViewFilterGroup = async ({
  id,
  input,
  gqlFields,
  expectToFail,
  token,
}: PerformMetadataQueryParams<UpdateViewFilterGroupInput> & {
  id: string;
}): CommonResponseBody<{
  updateViewFilterGroup: ViewFilterGroupDTO;
}> => {
  const graphqlOperation = updateViewFilterGroupQueryFactory({
    id,
    input,
    gqlFields,
  });

  const response = await makeMetadataApiRequest(graphqlOperation, token);

  if (expectToFail === true) {
    warnIfNoErrorButExpectedToFail({
      response,
      errorMessage: 'View Filter Group update should have failed but did not',
    });
  }

  if (expectToFail === false) {
    warnIfErrorButNotExpectedToFail({
      response,
      errorMessage: 'View Filter Group update has failed but should not',
    });
  }

  return { data: response.body.data, errors: response.body.errors };
};
