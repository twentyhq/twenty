import { isViewActionPermitted } from '@/views/utils/isViewActionPermitted';

const viewer = { canUpdate: false, canDelete: false, canShare: false };
const editor = { canUpdate: true, canDelete: false, canShare: false };

describe('isViewActionPermitted', () => {
  it.each([
    { isPermittedOnWorkspaceViews: true, expected: true },
    { isPermittedOnWorkspaceViews: false, expected: false },
  ])(
    'follows the role on a workspace view ($expected)',
    ({ isPermittedOnWorkspaceViews, expected }) => {
      expect(
        isViewActionPermitted({
          view: { isPrivate: false, callerPermissions: viewer },
          action: 'canUpdate',
          isPermittedOnWorkspaceViews,
        }),
      ).toBe(expected);
    },
  );

  it.each([
    {
      callerPermissions: viewer,
      action: 'canUpdate' as const,
      expected: false,
    },
    { callerPermissions: editor, action: 'canUpdate' as const, expected: true },
    {
      callerPermissions: editor,
      action: 'canDelete' as const,
      expected: false,
    },
    {
      callerPermissions: undefined,
      action: 'canDelete' as const,
      expected: true,
    },
  ])(
    'follows the share on a private view, whatever the role ($action: $expected)',
    ({ callerPermissions, action, expected }) => {
      expect(
        isViewActionPermitted({
          view: { isPrivate: true, callerPermissions },
          action,
          isPermittedOnWorkspaceViews: !expected,
        }),
      ).toBe(expected);
    },
  );
});
