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
            objectMetadataItemId: '20202020-0000-4000-8000-000000000001',
          },
        },
        { payload: null },
      ]),
    ).toEqual(['/settings/developers']);
  });
});
