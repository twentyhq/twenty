import { type AiRunScope } from 'twenty-shared/ai';

export const applyWorkflowAiAgentScopePermissionFlagChange = ({
  scope,
  permissionFlagUniversalIdentifier,
  isGranted,
}: {
  scope: AiRunScope | undefined;
  permissionFlagUniversalIdentifier: string;
  isGranted: boolean;
}): AiRunScope => {
  const otherUniversalIdentifiers = (
    scope?.permissionFlagUniversalIdentifiers ?? []
  ).filter(
    (existingUniversalIdentifier) =>
      existingUniversalIdentifier !== permissionFlagUniversalIdentifier,
  );

  return {
    ...scope,
    permissionFlagUniversalIdentifiers: isGranted
      ? [...otherUniversalIdentifiers, permissionFlagUniversalIdentifier]
      : otherUniversalIdentifiers,
  };
};
