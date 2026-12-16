import { SystemPermissionFlag } from 'twenty-shared/constants';

import { buildPendingPermissionsNoticeText } from 'src/engine/core-modules/application/application-pending-permissions-notification/utils/build-pending-permissions-notice-text.util';

const COMPANY = 'company-universal-identifier';

describe('buildPendingPermissionsNoticeText', () => {
  it('lists what the version asks for and links to the app', () => {
    expect(
      buildPendingPermissionsNoticeText({
        version: '2.0.0',
        applicationId: 'application-id',
        applicationName: 'Recorder',
        entries: [
          {
            type: 'allRecords',
            access: { canRead: true, canWrite: false, canDelete: false },
          },
          {
            type: 'objects',
            access: { canRead: false, canWrite: true, canDelete: true },
            objectUniversalIdentifiers: [COMPANY],
          },
          { type: 'setting', setting: 'canAccessAllTools' },
          {
            type: 'permissionFlag',
            permissionFlagUniversalIdentifier: SystemPermissionFlag.WORKFLOWS,
          },
        ],
        objectLabelsByUniversalIdentifier: { [COMPANY]: 'Companies' },
      }),
    ).toBe(
      [
        'Version 2.0.0 asks for more access:',
        '- Read all records',
        '- Write and delete Companies',
        '- Use all tools',
        '- Manage workflows',
        '',
        'The app keeps running with its current access until an admin approves it below or in [[app:application-id:Recorder]].',
      ].join('\n'),
    );
  });
});
