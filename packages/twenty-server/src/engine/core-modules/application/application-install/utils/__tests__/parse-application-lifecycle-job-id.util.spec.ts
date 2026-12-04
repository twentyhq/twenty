import { parseApplicationLifecycleJobId } from 'src/engine/core-modules/application/application-install/utils/parse-application-lifecycle-job-id.util';

const WORKSPACE_ID = '20202020-1c25-4d02-bf25-6aeccf7ea419';
const UNIVERSAL_IDENTIFIER = '4f2a1c3e-8b5d-4e7a-9c1f-2d3b4a5c6e7f';
const GENERATED_SUFFIX = '-0b1c2d3e-4f50-4617-8293-a4b5c6d7e8f9';

describe('parseApplicationLifecycleJobId', () => {
  it.each(['install', 'uninstall', 'upgrade'] as const)(
    'parses a %s job id of the workspace',
    (operation) => {
      expect(
        parseApplicationLifecycleJobId({
          jobId: `${operation}-application.${WORKSPACE_ID}.${UNIVERSAL_IDENTIFIER}${GENERATED_SUFFIX}`,
          workspaceId: WORKSPACE_ID,
        }),
      ).toEqual({ operation, universalIdentifier: UNIVERSAL_IDENTIFIER });
    },
  );

  it('ignores lifecycle jobs of another workspace', () => {
    expect(
      parseApplicationLifecycleJobId({
        jobId: `upgrade-application.other-workspace.${UNIVERSAL_IDENTIFIER}${GENERATED_SUFFIX}`,
        workspaceId: WORKSPACE_ID,
      }),
    ).toBeUndefined();
  });

  it('ignores unrelated jobs', () => {
    expect(
      parseApplicationLifecycleJobId({
        jobId: `sync-workspace.${WORKSPACE_ID}${GENERATED_SUFFIX}`,
        workspaceId: WORKSPACE_ID,
      }),
    ).toBeUndefined();
  });
});
