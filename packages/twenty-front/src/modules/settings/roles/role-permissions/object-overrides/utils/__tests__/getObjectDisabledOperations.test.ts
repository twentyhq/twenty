import { getObjectDisabledOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectDisabledOperations';

describe('getObjectDisabledOperations', () => {
  it('translates the actions an object disables into role operations', () => {
    expect(
      getObjectDisabledOperations({
        disabledObjectPermissionActions: [
          'canUpdateObjectRecords',
          'canCreateObjectRecords',
          'canDestroyObjectRecords',
        ],
      }),
    ).toEqual(['canUpdateAllRecords', 'canDestroyAllRecords']);
  });

  it('disables nothing without an object', () => {
    expect(getObjectDisabledOperations(undefined)).toEqual([]);
  });
});
