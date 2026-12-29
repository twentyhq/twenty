import { isDefined } from 'twenty-shared/utils';

import { type PerUrlApplication } from 'src/database/commands/oauth-application-cleanup/types/per-url-application.type';

export const pickApplicationsTakingStoreCardIdentity = ({
  perUrlApplications,
  workspaceIdsWithStoreCardApplication,
}: {
  perUrlApplications: PerUrlApplication[];
  workspaceIdsWithStoreCardApplication: Set<string>;
}): PerUrlApplication[] => {
  const oldestApplicationByWorkspaceId = new Map<string, PerUrlApplication>();

  for (const application of perUrlApplications) {
    const { workspaceId, createdAt } = application;
    const oldestApplication = oldestApplicationByWorkspaceId.get(workspaceId);

    if (
      !workspaceIdsWithStoreCardApplication.has(workspaceId) &&
      (!isDefined(oldestApplication) || createdAt < oldestApplication.createdAt)
    ) {
      oldestApplicationByWorkspaceId.set(workspaceId, application);
    }
  }

  return [...oldestApplicationByWorkspaceId.values()];
};
