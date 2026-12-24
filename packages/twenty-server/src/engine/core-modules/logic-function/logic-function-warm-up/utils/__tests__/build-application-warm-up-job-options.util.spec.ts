import { buildApplicationWarmUpJobOptions } from 'src/engine/core-modules/logic-function/logic-function-warm-up/utils/build-application-warm-up-job-options.util';

describe('buildApplicationWarmUpJobOptions', () => {
  it('identifies the job by its application, so that only one waits per application', () => {
    const params = {
      workspaceId: 'workspace-id',
      applicationUniversalIdentifier: 'application-universal-identifier',
    };

    expect(
      buildApplicationWarmUpJobOptions({ ...params, applicationId: 'first' }),
    ).toMatchObject({ ...params, id: 'warm-up-application-first' });
    expect(
      buildApplicationWarmUpJobOptions({ ...params, applicationId: 'second' })
        .id,
    ).toBe('warm-up-application-second');
  });
});
