import { runCoreWorkflowAsMeQueryFactory } from 'test/integration/graphql/suites/workflow/utils/run-core-workflow-as-me-query-factory.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';

export const runCoreWorkflowAsMe = async ({
  coreWorkflowId,
  token,
}: {
  coreWorkflowId: string;
  token: string;
}) => {
  const { body } = await makeGraphqlApiRequest(
    runCoreWorkflowAsMeQueryFactory({ coreWorkflowId }),
    token,
  );

  return body;
};
