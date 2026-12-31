import { isNonEmptyString } from '@sniptt/guards';
import { WORKSPACE_APPLICATION_UNIVERSAL_IDENTIFIER_ENVIRONMENT_VARIABLE } from 'twenty-shared/application';

export const getWorkspaceApplicationUniversalIdentifier = (): string => {
  const universalIdentifier =
    process.env[
      WORKSPACE_APPLICATION_UNIVERSAL_IDENTIFIER_ENVIRONMENT_VARIABLE
    ];

  if (!isNonEmptyString(universalIdentifier)) {
    throw new Error(
      `The workspace application has no identifier here. The twenty CLI provides it for projects that use defineWorkspaceApplication(). To load these files without the CLI, for example in a test, set ${WORKSPACE_APPLICATION_UNIVERSAL_IDENTIFIER_ENVIRONMENT_VARIABLE}.`,
    );
  }

  return universalIdentifier;
};
