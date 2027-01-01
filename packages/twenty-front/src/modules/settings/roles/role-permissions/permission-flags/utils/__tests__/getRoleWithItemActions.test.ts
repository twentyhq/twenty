import { getRoleWithItemActions } from '@/settings/roles/role-permissions/permission-flags/utils/getRoleWithItemActions';
import { type ItemPermissionFlagType } from 'twenty-shared/application';
import {
  ItemPermissionFlag,
  TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER,
} from 'twenty-shared/constants';

const WORKFLOW_ACTIONS = Object.values(ItemPermissionFlag).filter(
  (itemPermissionFlag) => itemPermissionFlag.startsWith('workflow.'),
);
const LOGIC_FUNCTION_ACTIONS = Object.values(ItemPermissionFlag).filter(
  (itemPermissionFlag) => itemPermissionFlag.startsWith('logicFunction.'),
);

const toUniversalIdentifiers = (
  itemPermissionFlags: ItemPermissionFlagType[],
) =>
  itemPermissionFlags.map(
    (itemPermissionFlag) =>
      TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER[itemPermissionFlag],
  );

describe('getRoleWithItemActions', () => {
  it('should replace the broad flag by the chosen actions and keep functions', () => {
    const { permissionFlagUniversalIdentifiers } = getRoleWithItemActions({
      role: {
        permissionFlagUniversalIdentifiers: [
          TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER.WORKSPACE,
          TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER.WORKFLOWS,
        ],
      },
      changeableItemPermissionFlags: WORKFLOW_ACTIONS,
      grantedItemPermissionFlags: ['workflow.read', 'workflow.run'],
    });

    expect([...(permissionFlagUniversalIdentifiers ?? [])].sort()).toEqual(
      [
        TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER.WORKSPACE,
        ...toUniversalIdentifiers([
          ...LOGIC_FUNCTION_ACTIONS,
          'workflow.read',
          'workflow.run',
        ]),
      ].sort(),
    );
  });

  it('should keep a broad flag that opens more than its actions', () => {
    expect(
      getRoleWithItemActions({
        role: {
          permissionFlagUniversalIdentifiers: [
            TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER.AI,
          ],
        },
        changeableItemPermissionFlags: ['agent.update', 'agent.delete'],
        grantedItemPermissionFlags: ['agent.read', 'agent.update'],
      }).permissionFlagUniversalIdentifiers,
    ).toEqual([
      TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER.AI,
      TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER['agent.update'],
    ]);
  });
});
