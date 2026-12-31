import { WORKSPACE_APPLICATION_UNIVERSAL_IDENTIFIER_ENVIRONMENT_VARIABLE } from 'twenty-shared/application';

import { PROXY_HEADER_ENVIRONMENT_VARIABLE } from '@/proxy-headers/constants/proxy-header-environment-variable.constant';
import { TARGET_ENVIRONMENT_VARIABLE } from '@/target/constants/target-environment-variable.constant';

const SCRUBBED_ENVIRONMENT_VARIABLES = new Set<string>([
  ...Object.values(TARGET_ENVIRONMENT_VARIABLE),
  ...Object.values(PROXY_HEADER_ENVIRONMENT_VARIABLE),
  'TWENTY_APP_ACCESS_TOKEN',
  'TWENTY_APP_APPLICATION_ACCESS_TOKEN',
  WORKSPACE_APPLICATION_UNIVERSAL_IDENTIFIER_ENVIRONMENT_VARIABLE,
]);

const CREDENTIAL_ENVIRONMENT_VARIABLE_PATTERN =
  /^TWENTY_.*(TOKEN|KEY|SECRET|PASSWORD)$/;

export const createAppWorkerEnvironment = (
  environment: NodeJS.ProcessEnv,
): NodeJS.ProcessEnv =>
  Object.fromEntries(
    Object.entries(environment).filter(
      ([name]) =>
        !SCRUBBED_ENVIRONMENT_VARIABLES.has(name) &&
        !CREDENTIAL_ENVIRONMENT_VARIABLE_PATTERN.test(name),
    ),
  );
