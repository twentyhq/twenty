import { resolveWorkspaceAppearance } from 'src/engine/core-modules/workspace/utils/resolve-workspace-appearance.util';

describe('resolveWorkspaceAppearance', () => {
  it('should return the stored values', () => {
    expect(
      resolveWorkspaceAppearance({ accentColor: 'violet', uiScale: 'Large' }),
    ).toEqual({ accentColor: 'violet', uiScale: 'Large' });
  });

  it('should return the defaults when the columns are not loaded', () => {
    expect(resolveWorkspaceAppearance({})).toEqual({
      accentColor: 'blue',
      uiScale: 'Normal',
    });
  });
});
