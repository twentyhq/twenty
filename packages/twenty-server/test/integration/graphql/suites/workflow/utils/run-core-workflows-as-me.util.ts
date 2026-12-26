import { runCoreWorkflowsAsMeQueryFactory } from 'test/integration/graphql/suites/workflow/utils/run-core-workflows-as-me-query-factory.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';

export const runCoreWorkflowsAsMe = async ({
  coreWorkflowIds,
  token,
}: {
  coreWorkflowIds: string[];
  token: string;
}) => {
  const { body } = await makeGraphqlApiRequest(
    runCoreWorkflowsAsMeQueryFactory({ coreWorkflowIds }),
    token,
  );

  return body;
};
