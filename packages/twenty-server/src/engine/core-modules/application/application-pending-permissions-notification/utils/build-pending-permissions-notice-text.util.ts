// the approval card below lists what is pending, in the reader's language
export const buildPendingPermissionsNoticeText = ({
  version,
  applicationId,
  applicationName,
}: {
  version: string;
  applicationId: string;
  applicationName: string;
}): string =>
  `Version ${version} asks for more access. The app keeps running with its current access until an admin approves it below or in [[app:${applicationId}:${applicationName}]].`;
