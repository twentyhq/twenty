import { workflowGraphqlRequest } from 'test/integration/graphql/suites/workflow/utils/workflow-graphql-request.util';

export type WorkflowRunStatusAndState = {
  status: string;
  state: { stepInfos: Record<string, { result?: unknown }> };
};

export const findWorkflowRunsByCoreWorkflowId = async (
  coreWorkflowId: string,
): Promise<WorkflowRunStatusAndState[]> => {
  const response = await workflowGraphqlRequest(
    `query WorkflowRuns($coreWorkflowId: UUID!) {
      workflowRuns(filter: { coreWorkflowId: { eq: $coreWorkflowId } }) {
        edges { node { status state } }
      }
    }`,
    { coreWorkflowId },
  );

  expect(response.body.errors).toBeUndefined();

  return response.body.data.workflowRuns.edges.map(
    ({ node }: { node: WorkflowRunStatusAndState }) => node,
  );
};
