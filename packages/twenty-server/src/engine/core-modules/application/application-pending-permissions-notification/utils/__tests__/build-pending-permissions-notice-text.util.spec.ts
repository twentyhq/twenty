import { buildPendingPermissionsNoticeText } from 'src/engine/core-modules/application/application-pending-permissions-notification/utils/build-pending-permissions-notice-text.util';

describe('buildPendingPermissionsNoticeText', () => {
  it('names the version and links to the app', () => {
    expect(
      buildPendingPermissionsNoticeText({
        version: '2.0.0',
        applicationId: 'application-id',
        applicationName: 'Recorder',
      }),
    ).toBe(
      'Version 2.0.0 asks for more access. The app keeps running with its current access until an admin approves it below or in [[app:application-id:Recorder]].',
    );
  });
});
