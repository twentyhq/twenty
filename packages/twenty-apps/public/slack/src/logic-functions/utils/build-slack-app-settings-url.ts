import { isNonEmptyString } from '@sniptt/guards';

export const buildSlackAppSettingsUrl = ({
  workspaceBaseUrl,
}: {
  workspaceBaseUrl: string | undefined;
}): string | undefined => {
  const applicationId = process.env.APPLICATION_ID;

  return isNonEmptyString(workspaceBaseUrl) && isNonEmptyString(applicationId)
    ? `${workspaceBaseUrl}/settings/applications/${applicationId}`
    : undefined;
};
