import { addQueryToEventStreamQueryFactory } from 'test/integration/metadata/suites/event-stream/utils/add-query-to-event-stream-query-factory.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { type CommonResponseBody } from 'test/integration/metadata/types/common-response-body.type';
import { type PerformMetadataQueryParams } from 'test/integration/metadata/types/perform-metadata-query.type';
import { warnIfErrorButNotExpectedToFail } from 'test/integration/metadata/utils/warn-if-error-but-not-expected-to-fail.util';
import { warnIfNoErrorButExpectedToFail } from 'test/integration/metadata/utils/warn-if-no-error-but-expected-to-fail.util';

import { type AddQuerySubscriptionInput } from 'src/engine/subscriptions/dtos/add-query-subscription.input';

export const addQueryToEventStream = async ({
  input,
  expectToFail = false,
  token,
}: PerformMetadataQueryParams<AddQuerySubscriptionInput>): CommonResponseBody<{
  addQueryToEventStream: boolean;
}> => {
  const graphqlOperation = addQueryToEventStreamQueryFactory({ input });

  const response = await makeMetadataApiRequest(graphqlOperation, token);

  if (expectToFail === true) {
    warnIfNoErrorButExpectedToFail({
      response,
      errorMessage:
        'Adding the query to the event stream should have failed but did not',
    });
  }

  if (expectToFail === false) {
    warnIfErrorButNotExpectedToFail({
      response,
      errorMessage:
        'Adding the query to the event stream has failed but should not',
    });
  }

  return { data: response.body.data, errors: response.body.errors };
};
