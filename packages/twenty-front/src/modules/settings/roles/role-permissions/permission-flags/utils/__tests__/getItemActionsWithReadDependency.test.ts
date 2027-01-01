import { getItemActionsWithReadDependency } from '@/settings/roles/role-permissions/permission-flags/utils/getItemActionsWithReadDependency';
import { type ItemPermissionFlagType } from 'twenty-shared/application';

const itemPermissionFlags: ItemPermissionFlagType[] = [
  'workflow.read',
  'workflow.run',
  'workflow.update',
];

describe('getItemActionsWithReadDependency', () => {
  it('should add see when another action is turned on', () => {
    expect(
      getItemActionsWithReadDependency({
        itemPermissionFlags,
        previousItemPermissionFlags: [],
        nextItemPermissionFlags: ['workflow.run'],
      }),
    ).toEqual(['workflow.read', 'workflow.run']);
  });

  it('should turn every action off with see', () => {
    expect(
      getItemActionsWithReadDependency({
        itemPermissionFlags,
        previousItemPermissionFlags: ['workflow.read', 'workflow.run'],
        nextItemPermissionFlags: ['workflow.run'],
      }),
    ).toEqual([]);
  });
});
