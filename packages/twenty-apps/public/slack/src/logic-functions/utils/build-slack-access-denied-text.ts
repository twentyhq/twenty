import { isNonEmptyString } from '@sniptt/guards';

import { SLACK_REQUEST_NOT_ATTRIBUTABLE_TEXT } from 'src/logic-functions/constants/slack-request-not-attributable-text';
import { type SlackAccessDenialReason } from 'src/logic-functions/types/slack-access-denial-reason.type';

const SLACK_APP_SETTINGS_PATH_LABEL = 'Settings > Apps > Slack';

const buildSlackAccountNotLinkedText = (
  slackAppSettingsUrl: string | undefined,
): string => {
  const slackAppSettingsReference = isNonEmptyString(slackAppSettingsUrl)
    ? `[${SLACK_APP_SETTINGS_PATH_LABEL}](${slackAppSettingsUrl})`
    : SLACK_APP_SETTINGS_PATH_LABEL;

  return `I can only help Slack accounts linked to a member of this Twenty workspace, and yours isn't linked yet. Linking happens in Twenty, not in Slack. Full Slack members are linked automatically when their Slack email matches their Twenty email. Guests, Slack Connect users and anyone whose emails differ need a Twenty admin to open ${slackAppSettingsReference} in Twenty and link them from the Settings tab. No Twenty account yet? Ask an admin to invite you with your Slack email. Then ask me again.`;
};

export const buildSlackAccessDeniedText = ({
  reason,
  slackAppSettingsUrl,
}: {
  reason: SlackAccessDenialReason;
  slackAppSettingsUrl: string | undefined;
}): string => {
  switch (reason) {
    case 'NOT_A_MEMBER':
      return buildSlackAccountNotLinkedText(slackAppSettingsUrl);
    case 'REQUEST_NOT_ATTRIBUTABLE':
      return SLACK_REQUEST_NOT_ATTRIBUTABLE_TEXT;
  }
};
