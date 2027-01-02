import { ItemPermissionFlag } from '@/constants/ItemPermissionFlag';
import { getGrantingPermissionFlagTypes } from '@/application/utils/getGrantingPermissionFlagTypes';
import { PermissionFlagType } from '@/constants/PermissionFlagType';

describe('getGrantingPermissionFlagTypes', () => {
  it('resolves an item action to the role flag that grants it', () => {
    expect(
      getGrantingPermissionFlagTypes(ItemPermissionFlag.WORKFLOW_RUN),
    ).toEqual([PermissionFlagType.WORKFLOWS]);
  });

  it('finds no role flag for an action only granted by itself', () => {
    expect(
      getGrantingPermissionFlagTypes(ItemPermissionFlag.INBOX_CHANNEL_OPEN),
    ).toEqual([]);
  });

  it('leaves a role flag as it is', () => {
    expect(getGrantingPermissionFlagTypes(PermissionFlagType.AI)).toEqual([
      PermissionFlagType.AI,
    ]);
  });
});
