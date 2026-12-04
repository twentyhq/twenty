import { getApplicationLifecycleStatusesById } from '@/settings/applications/utils/getApplicationLifecycleStatusesById';
import { ApplicationLifecycleOperation } from '~/generated-metadata/graphql';

describe('getApplicationLifecycleStatusesById', () => {
  it('keys installed apps by id and apps being installed by universal identifier', () => {
    expect(
      getApplicationLifecycleStatusesById({
        applications: [{ id: 'linkedin-id', universalIdentifier: 'linkedin' }],
        lifecycleJobs: [
          {
            universalIdentifier: 'linkedin',
            operation: ApplicationLifecycleOperation.UPGRADE,
            progress: 40,
          },
          {
            universalIdentifier: 'slack',
            operation: ApplicationLifecycleOperation.INSTALL,
          },
        ],
      }),
    ).toEqual({
      'linkedin-id': [
        {
          type: 'operationInProgress',
          operation: ApplicationLifecycleOperation.UPGRADE,
          progress: 40,
        },
      ],
      slack: [
        {
          type: 'operationInProgress',
          operation: ApplicationLifecycleOperation.INSTALL,
          progress: undefined,
        },
      ],
    });
  });
});
