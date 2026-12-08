import { PermissionFlagType } from 'twenty-shared/constants';

import { describeMissingPermissionFlags } from 'src/engine/core-modules/tool-provider/utils/describe-missing-permission-flags.util';

describe('describeMissingPermissionFlags', () => {
  it('should name a permission by its label in the role settings', () => {
    expect(describeMissingPermissionFlags([PermissionFlagType.LAYOUTS])).toBe(
      'the "Layouts" permission',
    );
    expect(
      describeMissingPermissionFlags([PermissionFlagType.DATA_MODEL]),
    ).toBe('the "Data Model" permission');
  });

  it('should list every missing permission', () => {
    expect(
      describeMissingPermissionFlags([
        PermissionFlagType.AI,
        PermissionFlagType.AI_SETTINGS,
      ]),
    ).toBe('the "Ask AI" and "AI" permissions');
  });
});
