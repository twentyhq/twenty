import { PermissionFlagType } from 'twenty-shared/constants';

import { buildToolNotAvailableOutput } from 'src/engine/core-modules/tool-provider/utils/build-tool-not-available-output.util';

describe('buildToolNotAvailableOutput', () => {
  it('should name the missing permission and who can grant it', () => {
    const output = buildToolNotAvailableOutput({
      toolName: 'save_page_layout',
      missingPermissionFlags: [PermissionFlagType.LAYOUTS],
    });

    expect(output.message).toBe(
      'Tool "save_page_layout" needs the "Layouts" permission',
    );
    expect(output.error).toContain(
      'A workspace admin can grant it in Settings → Members → Roles.',
    );
  });
});
