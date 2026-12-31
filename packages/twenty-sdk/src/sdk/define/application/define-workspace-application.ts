import { isDefined } from 'twenty-shared/utils';

import { defineApplication } from '@/sdk/define/application/define-application';
import { getWorkspaceApplicationUniversalIdentifier } from '@/sdk/define/application/get-workspace-application-universal-identifier';
import { WORKSPACE_APPLICATION_UNSUPPORTED_PROPERTIES } from '@/sdk/define/application/workspace-application-unsupported-properties.constant';
import { type WorkspaceApplicationConfig } from '@/sdk/define/common/types/loose-shared-types.type';
import { createValidationResult } from '@/sdk/define/common/utils/create-validation-result';

const getUnsupportedPropertyError = (property: string): string =>
  property === 'universalIdentifier'
    ? 'defineWorkspaceApplication() takes no universalIdentifier: the twenty CLI reads it from the target workspace. Use getWorkspaceApplicationUniversalIdentifier() where you need it.'
    : `defineWorkspaceApplication() does not support \`${property}\``;

export const defineWorkspaceApplication = (
  config: WorkspaceApplicationConfig,
): ReturnType<typeof defineApplication> => {
  const configByProperty: Record<string, unknown> = config;
  const unsupportedPropertyErrors =
    WORKSPACE_APPLICATION_UNSUPPORTED_PROPERTIES.filter((property) =>
      isDefined(configByProperty[property]),
    ).map(getUnsupportedPropertyError);

  const result = defineApplication({
    ...config,
    universalIdentifier: getWorkspaceApplicationUniversalIdentifier(),
  });

  return createValidationResult({
    config: result.config,
    errors: [...unsupportedPropertyErrors, ...result.errors],
    warnings: result.warnings,
  });
};
