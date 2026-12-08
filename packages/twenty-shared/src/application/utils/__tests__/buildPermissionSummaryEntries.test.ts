import { buildPermissionSummaryEntries } from '@/application/utils/buildPermissionSummaryEntries';
import { SystemPermissionFlag } from '@/constants/SystemPermissionFlag';

const COMPANY = 'company-universal-identifier';
const APP_OBJECT = 'app-object-universal-identifier';

describe('buildPermissionSummaryEntries', () => {
  it('orders all records, objects, data model, settings, then other flags', () => {
    expect(
      buildPermissionSummaryEntries({
        recordsPermissions: {
          canReadAllRecords: true,
          objects: [
            { objectUniversalIdentifier: COMPANY, canUpdateAllRecords: true },
          ],
        },
        canAccessAllTools: true,
        permissionFlagUniversalIdentifiers: [
          SystemPermissionFlag.WORKFLOWS,
          SystemPermissionFlag.DATA_MODEL,
        ],
      }).map((entry) => entry.type),
    ).toEqual([
      'allRecords',
      'objects',
      'permissionFlag',
      'setting',
      'permissionFlag',
    ]);
  });

  it('lists an object update grant when all records only allow create', () => {
    expect(
      buildPermissionSummaryEntries({
        recordsPermissions: {
          canCreateAllRecords: true,
          objects: [
            { objectUniversalIdentifier: COMPANY, canUpdateAllRecords: true },
          ],
        },
      }),
    ).toEqual([
      {
        type: 'allRecords',
        access: { canRead: false, canWrite: true, canDelete: false },
      },
      {
        type: 'objects',
        access: { canRead: false, canWrite: true, canDelete: false },
        objectUniversalIdentifiers: [COMPANY],
      },
    ]);
  });

  it('leaves out objects the application defines and unknown flags', () => {
    expect(
      buildPermissionSummaryEntries(
        {
          recordsPermissions: {
            objects: [
              {
                objectUniversalIdentifier: APP_OBJECT,
                canReadAllRecords: true,
              },
            ],
          },
          permissionFlagUniversalIdentifiers: ['unknown-flag'],
        },
        { appObjectUniversalIdentifiers: new Set([APP_OBJECT]) },
      ),
    ).toEqual([]);
  });
});
