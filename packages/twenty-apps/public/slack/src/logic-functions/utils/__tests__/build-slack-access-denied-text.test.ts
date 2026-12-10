import { describe, expect, it } from 'vitest';

import { SLACK_REQUEST_NOT_ATTRIBUTABLE_TEXT } from 'src/logic-functions/constants/slack-request-not-attributable-text';
import { buildSlackAccessDeniedText } from 'src/logic-functions/utils/build-slack-access-denied-text';

const SLACK_APP_SETTINGS_URL =
  'https://acme.twenty.com/settings/applications/application-1';

describe('buildSlackAccessDeniedText', () => {
  it('should say that linking happens in Twenty and name the path when no link is available', () => {
    const text = buildSlackAccessDeniedText({
      reason: 'NOT_A_MEMBER',
      slackAppSettingsUrl: undefined,
    });

    expect(text).toContain('Linking happens in Twenty, not in Slack.');
    expect(text).toContain(
      'open Settings > Apps > Slack in Twenty and link them from the Settings tab',
    );
    expect(text).not.toContain('](');
  });

  it('should turn the path into a link to the Slack app settings page', () => {
    const text = buildSlackAccessDeniedText({
      reason: 'NOT_A_MEMBER',
      slackAppSettingsUrl: SLACK_APP_SETTINGS_URL,
    });

    expect(text).toContain(
      `open [Settings > Apps > Slack](${SLACK_APP_SETTINGS_URL}) in Twenty`,
    );
  });

  it('should tell guests and Slack Connect users that a matching email is not enough', () => {
    const text = buildSlackAccessDeniedText({
      reason: 'NOT_A_MEMBER',
      slackAppSettingsUrl: undefined,
    });

    expect(text).toContain(
      'Full Slack members are linked automatically when their Slack email matches their Twenty email.',
    );
    expect(text).toContain(
      'Guests, Slack Connect users and anyone whose emails differ need a Twenty admin',
    );
  });

  it('should not send a linked member to the settings page when the request could not be attributed', () => {
    expect(
      buildSlackAccessDeniedText({
        reason: 'REQUEST_NOT_ATTRIBUTABLE',
        slackAppSettingsUrl: SLACK_APP_SETTINGS_URL,
      }),
    ).toBe(SLACK_REQUEST_NOT_ATTRIBUTABLE_TEXT);
  });
});
