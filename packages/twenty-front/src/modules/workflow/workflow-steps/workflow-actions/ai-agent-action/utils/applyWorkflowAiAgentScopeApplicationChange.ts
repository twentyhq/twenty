import { type AiRunScope } from 'twenty-shared/ai';

export const applyWorkflowAiAgentScopeApplicationChange = ({
  scope,
  applicationUniversalIdentifier,
  isGranted,
}: {
  scope: AiRunScope | undefined;
  applicationUniversalIdentifier: string;
  isGranted: boolean;
}): AiRunScope => {
  const otherApplicationPermissions = (
    scope?.applicationPermissions ?? []
  ).filter(
    (applicationPermission) =>
      applicationPermission.applicationUniversalIdentifier !==
      applicationUniversalIdentifier,
  );

  return {
    ...scope,
    applicationPermissions: isGranted
      ? [
          ...otherApplicationPermissions,
          {
            applicationUniversalIdentifier,
            canAccessApplication: true,
            canAccessAllPermissionFlags: true,
          },
        ]
      : otherApplicationPermissions,
  };
};
