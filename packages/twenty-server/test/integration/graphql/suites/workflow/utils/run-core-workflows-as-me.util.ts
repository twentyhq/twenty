import request from 'supertest';

export const runCoreWorkflowsAsMe = async ({
  coreWorkflowIds,
  token,
}: {
  coreWorkflowIds: string[];
  token: string;
}) => {
  const { body } = await request(`http://localhost:${APP_PORT}`)
    .post('/graphql')
    .set('Authorization', `Bearer ${token}`)
    .send({
      query: `mutation ($input: RunCoreWorkflowsAsMeInput!) { runCoreWorkflowsAsMe(input: $input) }`,
      variables: { input: { coreWorkflowIds } },
    });

  return body;
};
