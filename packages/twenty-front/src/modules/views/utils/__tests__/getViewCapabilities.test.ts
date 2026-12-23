import { ViewKey } from '@/views/types/ViewKey';
import { getViewCapabilities } from '@/views/utils/getViewCapabilities';

const member = {
  userWorkspaceId: 'user-1',
  hasViewsPermission: false,
  hasLayoutsPermission: false,
  isLayoutCustomizationModeEnabled: false,
};
const admin = {
  ...member,
  hasViewsPermission: true,
  hasLayoutsPermission: true,
};

const view = { key: null, createdByUserWorkspaceId: 'user-1' };

describe('getViewCapabilities', () => {
  it('should let anyone edit and delete a private view in the side panel', () => {
    expect(getViewCapabilities({ view, kind: 'private', ...member })).toEqual({
      canEdit: true,
      canDelete: true,
      canReorder: false,
      canChangeVisibility: false,
      editSurface: 'sidePanel',
    });
  });

  it('should not let a member without the Views permission touch a workspace view', () => {
    const capabilities = getViewCapabilities({
      view,
      kind: 'workspace',
      ...member,
    });

    expect(capabilities.canEdit).toBe(false);
    expect(capabilities.canDelete).toBe(false);
    expect(capabilities.canChangeVisibility).toBe(false);
  });

  it('should edit a workspace view in layout customization and delete it only there', () => {
    expect(
      getViewCapabilities({ view, kind: 'workspace', ...admin }),
    ).toMatchObject({
      canEdit: true,
      canDelete: false,
      canReorder: true,
      editSurface: 'layoutCustomization',
    });
    expect(
      getViewCapabilities({
        view,
        kind: 'workspace',
        ...admin,
        isLayoutCustomizationModeEnabled: true,
      }).canDelete,
    ).toBe(true);
  });

  it('should fall back to the side panel for a workspace view without the Layouts permission', () => {
    expect(
      getViewCapabilities({
        view,
        kind: 'workspace',
        ...admin,
        hasLayoutsPermission: false,
      }),
    ).toMatchObject({
      canEdit: true,
      canDelete: true,
      canReorder: false,
      editSurface: 'sidePanel',
    });
  });

  it('should never delete the index view', () => {
    expect(
      getViewCapabilities({
        view: { ...view, key: ViewKey.INDEX },
        kind: 'workspace',
        ...admin,
        isLayoutCustomizationModeEnabled: true,
      }).canDelete,
    ).toBe(false);
  });

  it('should let only its creator make a workspace view private', () => {
    expect(
      getViewCapabilities({ view, kind: 'workspace', ...admin })
        .canChangeVisibility,
    ).toBe(true);
    expect(
      getViewCapabilities({
        view: { ...view, createdByUserWorkspaceId: 'user-2' },
        kind: 'workspace',
        ...admin,
      }).canChangeVisibility,
    ).toBe(false);
  });
});
