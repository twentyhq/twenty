import { getGrantsWithRecordOperation } from '@/ai/permissions/utils/getGrantsWithRecordOperation';
import { getObjectOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectOperations';

describe('getGrantsWithRecordOperation', () => {
  it('grants see along with edit on one object only', () => {
    const role = getGrantsWithRecordOperation({
      grants: {},
      operation: 'canUpdateAllRecords',
      isEnabled: true,
      objectUniversalIdentifier: 'company',
    });

    expect(
      getObjectOperations({
        role,
        objectUniversalIdentifier: 'company',
      }),
    ).toEqual(['canReadAllRecords', 'canUpdateAllRecords']);
    expect(
      getObjectOperations({
        role,
        objectUniversalIdentifier: 'person',
      }),
    ).toEqual([]);
  });

  it('removes every operation of an object when see is turned off, even if all records stay readable', () => {
    const role = getGrantsWithRecordOperation({
      grants: getGrantsWithRecordOperation({
        grants: {},
        operation: 'canUpdateAllRecords',
        isEnabled: true,
      }),
      operation: 'canReadAllRecords',
      isEnabled: false,
      objectUniversalIdentifier: 'opportunity',
    });

    expect(getObjectOperations({ role })).toEqual([
      'canReadAllRecords',
      'canUpdateAllRecords',
    ]);
    expect(
      getObjectOperations({
        role,
        objectUniversalIdentifier: 'opportunity',
      }),
    ).toEqual([]);
  });

  it('keeps see when only edit is turned off', () => {
    const role = getGrantsWithRecordOperation({
      grants: getGrantsWithRecordOperation({
        grants: {},
        operation: 'canUpdateAllRecords',
        isEnabled: true,
      }),
      operation: 'canUpdateAllRecords',
      isEnabled: false,
    });

    expect(getObjectOperations({ role })).toEqual(['canReadAllRecords']);
  });
});
