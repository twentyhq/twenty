export const APPLICATION_LIFECYCLE_OPERATIONS = [
  'install',
  'uninstall',
  'upgrade',
] as const;

export type ApplicationLifecycleOperation =
  (typeof APPLICATION_LIFECYCLE_OPERATIONS)[number];

export const buildApplicationLifecycleJobId = ({
  operation,
  workspaceId,
  universalIdentifier,
}: {
  operation: ApplicationLifecycleOperation;
  workspaceId: string;
  universalIdentifier: string;
}): string => `${operation}-application.${workspaceId}.${universalIdentifier}`;
