import { type SettingsApplicationLifecycleJob } from '@/settings/applications/types/SettingsApplicationLifecycleJob';
import { type SettingsWorkspaceApplicationStatus } from '@/settings/applications/types/SettingsWorkspaceApplicationStatus';
import { type ApplicationWithoutRelation } from '@/applications/types/ApplicationWithoutRelation';

// Apps not installed yet are keyed by universal identifier, like their pending rows
export const getApplicationLifecycleStatusesById = ({
  applications,
  lifecycleJobs,
}: {
  applications: Pick<
    ApplicationWithoutRelation,
    'id' | 'universalIdentifier'
  >[];
  lifecycleJobs: SettingsApplicationLifecycleJob[];
}): Record<string, SettingsWorkspaceApplicationStatus[]> => {
  const applicationIdByUniversalIdentifier = new Map(
    applications.map(({ id, universalIdentifier }) => [
      universalIdentifier,
      id,
    ]),
  );

  return Object.fromEntries(
    lifecycleJobs.map(({ universalIdentifier, operation, progress }) => [
      applicationIdByUniversalIdentifier.get(universalIdentifier) ??
        universalIdentifier,
      [{ type: 'operationInProgress', operation, progress }],
    ]),
  );
};
