/* @license Enterprise */

export type AdditionalConnectedAccount = {
  applicationId: string | null;
  userWorkspaceId: string;
  // Its stored row is not counted, so a reconnection moves the account instead of adding one.
  reconnectingConnectedAccountId?: string;
};
