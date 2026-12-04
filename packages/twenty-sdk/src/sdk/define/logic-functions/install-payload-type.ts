export type InstallPayload = {
  previousVersion?: string;
  newVersion: string;
};

export type InstallHandler = (payload: InstallPayload) => any | Promise<any>;

export type PostInstallPayload = InstallPayload & {
  // Wider access this version requests waits for an approval, which then runs the post-approval hook
  hasPendingPermissions?: boolean;
};

export type PostInstallHandler = (
  payload: PostInstallPayload,
) => any | Promise<any>;
