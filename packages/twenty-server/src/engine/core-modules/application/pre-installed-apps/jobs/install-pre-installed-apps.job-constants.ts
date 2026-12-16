export const INSTALL_PRE_INSTALLED_APPS_JOB_NAME = 'InstallPreInstalledAppsJob';

export const INSTALL_PRE_INSTALLED_APPS_MAX_DEFERRED_OPERATIONS_WAIT_ATTEMPTS = 30;

export const INSTALL_PRE_INSTALLED_APPS_INITIAL_WAIT_DELAY_MILLISECONDS = 2_000;

export const INSTALL_PRE_INSTALLED_APPS_MAX_WAIT_DELAY_MILLISECONDS = 300_000;

export type InstallPreInstalledAppsJobData = {
  workspaceId: string;
  deferredOperationsWaitAttempt?: number;
};
