import { findApplyApplicationJobStatus } from 'test/integration/metadata/suites/application/utils/find-apply-application-job-status.util';
import { type TriggerApplyApplicationFactoryInput } from 'test/integration/metadata/suites/application/utils/trigger-apply-application-query-factory.util';
import { triggerApplyApplication } from 'test/integration/metadata/suites/application/utils/trigger-apply-application.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';
import { waitForDeferredWorkspaceOperationsOrThrow } from 'test/integration/utils/wait-for-deferred-workspace-operations-or-throw.util';
import { isDefined } from 'twenty-shared/utils';

import { type ApplyApplicationJobStatusDTO } from 'src/engine/core-modules/application/application-development/dtos/apply-application-job-status.dto';

export const applyApplicationAndWait = async ({
  input,
  token,
}: {
  input: TriggerApplyApplicationFactoryInput;
  token: string;
}): Promise<ApplyApplicationJobStatusDTO> => {
  const { data, errors } = await triggerApplyApplication({
    input,
    token,
    expectToFail: false,
  });

  expect(errors).toBeUndefined();

  await waitForAllJobsToFinish();
  await waitForDeferredWorkspaceOperationsOrThrow();

  const {
    data: { findApplyApplicationJobStatus: status },
  } = await findApplyApplicationJobStatus({
    input: {
      universalIdentifier: input.manifest.application.universalIdentifier,
      jobId: data.triggerApplyApplication.jobId,
    },
    token,
    expectToFail: false,
  });

  if (!isDefined(status)) {
    throw new Error('The apply job has no status');
  }

  return status;
};
