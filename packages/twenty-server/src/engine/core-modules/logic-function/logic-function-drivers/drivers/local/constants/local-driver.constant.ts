import { CHILD_PROCESS_INHERITED_ENVIRONMENT_VARIABLE_NAMES } from 'src/engine/core-modules/application/application-package/constants/yarn-engine/install-yarn-dependencies.cjs';

export const LAYER_BUILD_LOCK_TTL_MS = 120_000;
export const LAYER_BUILD_LOCK_RETRY_MS = 500;
export const LAYER_BUILD_LOCK_MAX_RETRIES = 240;

export const LAYER_BUILD_READY_SENTINEL = '.twenty-layer-ready';

export const PREBUILT_BUNDLE_FILE_NAME = 'prebuilt-logic-function.mjs';
export const PREBUILT_CHECKSUM_FILE_NAME = 'prebuilt-bundle.checksum';

export const PREBUILT_INSTALL_LOCK_TTL_MS = 180_000;
export const PREBUILT_INSTALL_LOCK_RETRY_MS = 1_000;
export const PREBUILT_INSTALL_LOCK_MAX_RETRIES = 180;

export const LOCAL_CHILD_PROCESS_INHERITED_ENV_VARIABLE_NAMES = [
  ...CHILD_PROCESS_INHERITED_ENVIRONMENT_VARIABLE_NAMES,
  'HOME',
];
