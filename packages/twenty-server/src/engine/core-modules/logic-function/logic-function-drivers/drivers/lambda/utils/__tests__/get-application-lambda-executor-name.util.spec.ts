import { getApplicationLambdaExecutorName } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/get-application-lambda-executor-name.util';

const WORKSPACE_ID = '20202020-1c25-4d02-bf25-6aeccf7ea419';
const APPLICATION_UNIVERSAL_IDENTIFIER = 'a1b2c3d4-0000-4000-8000-000000000001';

describe('getApplicationLambdaExecutorName', () => {
  it('names the same application differently in two workspaces', () => {
    expect(
      getApplicationLambdaExecutorName({
        workspaceId: WORKSPACE_ID,
        applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
      }),
    ).not.toBe(
      getApplicationLambdaExecutorName({
        workspaceId: '3b8e6458-5fc1-4e63-8563-008ccddaa6db',
        applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
      }),
    );
  });

  it('names two applications of one workspace differently', () => {
    expect(
      getApplicationLambdaExecutorName({
        workspaceId: WORKSPACE_ID,
        applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
      }),
    ).not.toBe(
      getApplicationLambdaExecutorName({
        workspaceId: WORKSPACE_ID,
        applicationUniversalIdentifier: 'a1b2c3d4-0000-4000-8000-000000000002',
      }),
    );
  });

  it('does not depend on where the workspace id ends', () => {
    expect(
      getApplicationLambdaExecutorName({
        workspaceId: 'ab',
        applicationUniversalIdentifier: 'c',
      }),
    ).not.toBe(
      getApplicationLambdaExecutorName({
        workspaceId: 'a',
        applicationUniversalIdentifier: 'bc',
      }),
    );
  });

  it('fits the 64 characters of a Lambda name', () => {
    expect(
      getApplicationLambdaExecutorName({
        workspaceId: WORKSPACE_ID,
        applicationUniversalIdentifier: 'x'.repeat(200),
      }),
    ).toMatch(/^app-[a-f0-9]{40}$/);
  });
});
