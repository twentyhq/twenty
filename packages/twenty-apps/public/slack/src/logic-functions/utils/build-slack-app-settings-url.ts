import { isNonEmptyString } from '@sniptt/guards';

import { SLACK_USER_LINKS_SETTINGS_MENU_ITEM_SLUG } from 'src/constants/slack-user-links-settings-menu-item-slug.constant';

export const buildSlackAppSettingsUrl = ({
  workspaceBaseUrl,
  applicationId,
}: {
  workspaceBaseUrl: string | undefined;
  applicationId: string | undefined;
}): string | undefined =>
  isNonEmptyString(workspaceBaseUrl) && isNonEmptyString(applicationId)
    ? `${workspaceBaseUrl}/settings/applications/${applicationId}#${SLACK_USER_LINKS_SETTINGS_MENU_ITEM_SLUG}`
    : undefined;
