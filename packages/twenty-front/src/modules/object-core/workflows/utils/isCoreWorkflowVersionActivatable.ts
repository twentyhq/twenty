export const isCoreWorkflowVersionActivatable = ({
  coreWorkflowVersion,
  lastPublishedVersionId,
}: {
  coreWorkflowVersion: { id: string; status: string };
  lastPublishedVersionId: string | null | undefined;
}): boolean =>
  coreWorkflowVersion.status === 'DRAFT' ||
  (coreWorkflowVersion.status === 'DEACTIVATED' &&
    coreWorkflowVersion.id === lastPublishedVersionId);
