import { resolveWorkspaceAppearance } from 'src/engine/core-modules/workspace/utils/resolve-workspace-appearance.util';

describe('resolveWorkspaceAppearance', () => {
  it('should return the defaults when the feature is disabled', () => {
    expect(
      resolveWorkspaceAppearance({
        workspace: { accentColor: 'violet', uiScale: 'Large' },
        isWorkspaceAppearanceEnabled: false,
      }),
    ).toEqual({ accentColor: 'blue', uiScale: 'Normal' });
  });

  it('should return the stored values when the feature is enabled', () => {
    expect(
      resolveWorkspaceAppearance({
        workspace: { accentColor: 'violet', uiScale: 'Large' },
        isWorkspaceAppearanceEnabled: true,
      }),
    ).toEqual({ accentColor: 'violet', uiScale: 'Large' });
  });

  it('should return the defaults when the feature is enabled but the columns are not loaded', () => {
    expect(
      resolveWorkspaceAppearance({
        workspace: {},
        isWorkspaceAppearanceEnabled: true,
      }),
    ).toEqual({ accentColor: 'blue', uiScale: 'Normal' });
  });
});
