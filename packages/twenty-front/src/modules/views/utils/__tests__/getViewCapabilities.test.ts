import { ViewKey } from '@/views/types/ViewKey';
import { getViewCapabilities } from '@/views/utils/getViewCapabilities';

const member = {
  hasViewsPermission: false,
  hasLayoutsPermission: false,
  isLayoutCustomizationModeEnabled: false,
};
const admin = {
  ...member,
  hasViewsPermission: true,
  hasLayoutsPermission: true,
};

const privateView = { key: null, isPrivate: true };
const sharedView = { key: null, isPrivate: false };

describe('getViewCapabilities', () => {
  it.each([
    ['a member', member],
    ['an admin', admin],
  ])(
    'should let %s edit and delete a private view in the side panel',
    (_, user) => {
      expect(getViewCapabilities({ view: privateView, ...user })).toEqual({
        canEdit: true,
        canDelete: true,
        editSurface: 'sidePanel',
      });
    },
  );

  it('should not let a member without the Views permission touch a shared view', () => {
    expect(getViewCapabilities({ view: sharedView, ...member })).toMatchObject({
      canEdit: false,
      canDelete: false,
    });
  });

  it('should edit a shared view in layout customization and delete it only there', () => {
    expect(getViewCapabilities({ view: sharedView, ...admin })).toEqual({
      canEdit: true,
      canDelete: false,
      editSurface: 'layoutCustomization',
    });
    expect(
      getViewCapabilities({
        view: sharedView,
        ...admin,
        isLayoutCustomizationModeEnabled: true,
      }).canDelete,
    ).toBe(true);
  });

  it('should fall back to the side panel for a shared view without the Layouts permission', () => {
    expect(
      getViewCapabilities({
        view: sharedView,
        ...admin,
        hasLayoutsPermission: false,
      }),
    ).toEqual({
      canEdit: true,
      canDelete: true,
      editSurface: 'sidePanel',
    });
  });

  it('should never delete the default view', () => {
    expect(
      getViewCapabilities({
        view: { ...sharedView, key: ViewKey.INDEX },
        ...admin,
        isLayoutCustomizationModeEnabled: true,
      }),
    ).toMatchObject({ canEdit: true, canDelete: false });
  });
});
