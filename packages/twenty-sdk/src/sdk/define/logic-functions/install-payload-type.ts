export type InstallPayload = {
  previousVersion?: string;
  newVersion: string;
};

export type InstallHandler = (payload: InstallPayload) => any | Promise<any>;

export type PostInstallPayload = InstallPayload & {
  hasPendingPermissions?: boolean;
};

export type PostInstallHandler = (
  payload: PostInstallPayload,
) => any | Promise<any>;
