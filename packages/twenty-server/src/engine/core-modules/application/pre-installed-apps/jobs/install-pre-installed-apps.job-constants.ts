export const INSTALL_PRE_INSTALLED_APPS_JOB_NAME = 'InstallPreInstalledAppsJob';

// Long enough to outlast the recovery of an operation left in progress by a stopped worker.
export const INSTALL_PRE_INSTALLED_APPS_MAX_DEFERRED_OPERATIONS_WAIT_ATTEMPTS = 30;

export const INSTALL_PRE_INSTALLED_APPS_INITIAL_WAIT_DELAY_MILLISECONDS = 2_000;

export const INSTALL_PRE_INSTALLED_APPS_MAX_WAIT_DELAY_MILLISECONDS = 300_000;

export type InstallPreInstalledAppsJobData = {
  workspaceId: string;
  deferredOperationsWaitAttempt?: number;
};
