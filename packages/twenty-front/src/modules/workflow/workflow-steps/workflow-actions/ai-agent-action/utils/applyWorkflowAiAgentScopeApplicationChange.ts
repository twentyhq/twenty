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
  const otherApplicationUniversalIdentifiers = (
    scope?.applicationUniversalIdentifiers ?? []
  ).filter(
    (existingUniversalIdentifier) =>
      existingUniversalIdentifier !== applicationUniversalIdentifier,
  );

  return {
    ...scope,
    applicationUniversalIdentifiers: isGranted
      ? [
          ...otherApplicationUniversalIdentifiers,
          applicationUniversalIdentifier,
        ]
      : otherApplicationUniversalIdentifiers,
  };
};
