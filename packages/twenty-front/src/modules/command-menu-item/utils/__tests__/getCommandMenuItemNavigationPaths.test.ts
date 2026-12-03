import { getCommandMenuItemNavigationPaths } from '@/command-menu-item/utils/getCommandMenuItemNavigationPaths';

describe('getCommandMenuItemNavigationPaths', () => {
  it('should return the paths of the commands that navigate', () => {
    expect(
      getCommandMenuItemNavigationPaths([
        {
          payload: {
            __typename: 'PathCommandMenuItemPayload',
            path: '/settings/developers',
          },
        },
        {
          payload: {
            __typename: 'ObjectMetadataCommandMenuItemPayload',
          },
        },
        { payload: null },
      ]),
    ).toEqual(['/settings/developers']);
  });
});
