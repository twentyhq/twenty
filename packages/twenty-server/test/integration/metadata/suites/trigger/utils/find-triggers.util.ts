import gql from 'graphql-tag';
import { TRIGGER_GQL_FIELDS } from 'test/integration/metadata/suites/trigger/constants/trigger-gql-fields.constant';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { type CommonResponseBody } from 'test/integration/metadata/types/common-response-body.type';
import { type PerformMetadataQueryParams } from 'test/integration/metadata/types/perform-metadata-query.type';
import { warnIfErrorButNotExpectedToFail } from 'test/integration/metadata/utils/warn-if-error-but-not-expected-to-fail.util';
import { warnIfNoErrorButExpectedToFail } from 'test/integration/metadata/utils/warn-if-no-error-but-expected-to-fail.util';

import { type TriggerDTO } from 'src/engine/metadata-modules/trigger/dtos/trigger.dto';

type FindTriggersInput = {
  logicFunctionId?: string;
  agentId?: string;
  workflowId?: string;
};

export const findTriggers = async ({
  input,
  gqlFields = TRIGGER_GQL_FIELDS,
  expectToFail = false,
  token,
}: PerformMetadataQueryParams<FindTriggersInput>): CommonResponseBody<{
  triggers: TriggerDTO[];
}> => {
  const response = await makeMetadataApiRequest(
    {
      query: gql`
        query Triggers($logicFunctionId: UUID, $agentId: UUID, $workflowId: UUID) {
          triggers(
            logicFunctionId: $logicFunctionId
            agentId: $agentId
            workflowId: $workflowId
          ) {
            ${gqlFields}
          }
        }
      `,
      variables: input,
    },
    token,
  );

  if (expectToFail) {
    warnIfNoErrorButExpectedToFail({
      response,
      errorMessage: 'Finding triggers should have failed but did not',
    });
  } else {
    warnIfErrorButNotExpectedToFail({
      response,
      errorMessage: 'Finding triggers has failed but should not',
    });
  }

  return { data: response.body.data, errors: response.body.errors };
};
