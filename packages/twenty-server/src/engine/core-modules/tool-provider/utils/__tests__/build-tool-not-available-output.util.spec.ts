import { PermissionFlagType } from 'twenty-shared/constants';

import { buildToolNotAvailableOutput } from 'src/engine/core-modules/tool-provider/utils/build-tool-not-available-output.util';

describe('buildToolNotAvailableOutput', () => {
  it('should give no reason when no permission is missing', () => {
    expect(
      buildToolNotAvailableOutput({ toolName: 'create_complete_dashboard' }),
    ).toEqual({
      success: false,
      message: 'Tool "create_complete_dashboard" is not available',
      error:
        'Tool "create_complete_dashboard" is not available in this context.',
    });
  });

  it('should name the missing permission and who can grant it', () => {
    const output = buildToolNotAvailableOutput({
      toolName: 'create_complete_dashboard',
      missingPermissionFlags: [PermissionFlagType.LAYOUTS],
    });

    expect(output.success).toBe(false);
    expect(output.message).toBe(
      'Tool "create_complete_dashboard" needs the "Layouts" permission',
    );
    expect(output.error).toContain(
      'exists, but the current role lacks the "Layouts" permission',
    );
    expect(output.error).toContain(
      'A workspace admin can grant it in Settings → Members → Roles.',
    );
  });
});
