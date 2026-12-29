import { type PerUrlApplication } from 'src/database/commands/oauth-application-cleanup/types/per-url-application.type';

// A workspace holds one application per identifier: its oldest one takes the card's, unless it already has the card's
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
      (oldestApplication === undefined ||
        createdAt < oldestApplication.createdAt)
    ) {
      oldestApplicationByWorkspaceId.set(workspaceId, application);
    }
  }

  return [...oldestApplicationByWorkspaceId.values()];
};
