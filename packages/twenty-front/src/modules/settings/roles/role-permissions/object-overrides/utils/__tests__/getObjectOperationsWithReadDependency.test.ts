import { getObjectOperationsWithReadDependency } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectOperationsWithReadDependency';

describe('getObjectOperationsWithReadDependency', () => {
  it('should add See when a change is picked', () => {
    expect(
      getObjectOperationsWithReadDependency({
        previousOperations: [],
        nextOperations: ['canSoftDeleteAllRecords'],
      }),
    ).toEqual(['canReadAllRecords', 'canSoftDeleteAllRecords']);
  });

  it('should drop every change when See is dropped', () => {
    expect(
      getObjectOperationsWithReadDependency({
        previousOperations: ['canReadAllRecords', 'canUpdateAllRecords'],
        nextOperations: ['canUpdateAllRecords'],
      }),
    ).toEqual([]);
  });

  it('should keep the canonical order', () => {
    expect(
      getObjectOperationsWithReadDependency({
        previousOperations: ['canReadAllRecords'],
        nextOperations: ['canDestroyAllRecords', 'canReadAllRecords'],
      }),
    ).toEqual(['canReadAllRecords', 'canDestroyAllRecords']);
  });
});
