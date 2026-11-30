export const INSTALL_PRE_INSTALLED_APPS_JOB_NAME = 'InstallPreInstalledAppsJob';

export const INSTALL_PRE_INSTALLED_APPS_JOB_RETRY_LIMIT = 6;

export const INSTALL_PRE_INSTALLED_APPS_JOB_INITIAL_RETRY_DELAY_MILLISECONDS = 2_000;

export type InstallPreInstalledAppsJobData = {
  workspaceId: string;
};
