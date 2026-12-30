import { isNonEmptyString } from '@sniptt/guards';

export type DependencyApplication = {
  universalIdentifier: string;
  environmentVariableName: string;
};

export const DEPENDENCY_APPLICATIONS_ENVIRONMENT_VARIABLE =
  'TWENTY_DEPENDENCY_APPLICATIONS';

export const getDependencyApplications = (
  environment: Record<string, string | undefined>,
): DependencyApplication[] =>
  (environment[DEPENDENCY_APPLICATIONS_ENVIRONMENT_VARIABLE] ?? '')
    .split(',')
    .map((name) => name.trim())
    .flatMap((environmentVariableName) => {
      const universalIdentifier = environment[environmentVariableName];

      return isNonEmptyString(universalIdentifier)
        ? [{ universalIdentifier, environmentVariableName }]
        : [];
    });
