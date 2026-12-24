import { buildLogicFunctionWarmUpJobs } from 'src/engine/core-modules/logic-function/logic-function-warm-up/utils/build-logic-function-warm-up-jobs.util';

describe('buildLogicFunctionWarmUpJobs', () => {
  it('builds one job per function, scoped to its workspace and application', () => {
    const scope = {
      workspaceId: 'workspace-id',
      applicationUniversalIdentifier: 'application-universal-identifier',
    };

    expect(
      buildLogicFunctionWarmUpJobs({
        ...scope,
        applicationId: 'application-id',
        logicFunctionUniversalIdentifiers: ['first', 'second'],
      }),
    ).toEqual(
      ['first', 'second'].map((logicFunctionUniversalIdentifier) => ({
        ...scope,
        data: {
          workspaceId: 'workspace-id',
          applicationId: 'application-id',
          logicFunctionUniversalIdentifier,
        },
      })),
    );
  });
});
