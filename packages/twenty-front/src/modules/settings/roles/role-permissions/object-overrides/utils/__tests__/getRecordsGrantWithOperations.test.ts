import { getRecordsGrantWithOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getRecordsGrantWithOperations';

describe('getRecordsGrantWithOperations', () => {
  it('should set the four operations and leave an unset create grant unset', () => {
    expect(
      getRecordsGrantWithOperations({
        recordsGrant: {},
        operations: ['canReadObjectRecords'],
      }),
    ).toEqual({
      canReadAllRecords: true,
      canUpdateAllRecords: false,
      canSoftDeleteAllRecords: false,
      canDestroyAllRecords: false,
    });
  });

  it('should change only the given operations', () => {
    expect(
      getRecordsGrantWithOperations({
        recordsGrant: { canReadAllRecords: true },
        operations: [],
        changedOperations: ['canDestroyObjectRecords'],
      }),
    ).toEqual({ canReadAllRecords: true, canDestroyAllRecords: false });
  });

  it('should keep a stored create grant until edit changes', () => {
    const recordsGrant = {
      canReadAllRecords: true,
      canCreateAllRecords: true,
      canUpdateAllRecords: false,
    };

    expect(
      getRecordsGrantWithOperations({ recordsGrant, operations: [] }),
    ).toMatchObject({ canCreateAllRecords: true, canUpdateAllRecords: false });
    expect(
      getRecordsGrantWithOperations({
        recordsGrant: { ...recordsGrant, canUpdateAllRecords: true },
        operations: ['canReadObjectRecords'],
      }),
    ).toMatchObject({ canCreateAllRecords: false, canUpdateAllRecords: false });
  });
});
