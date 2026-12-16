import gql from 'graphql-tag';
import { createManyNavigationMenuItems } from 'test/integration/metadata/suites/navigation-menu-item/utils/create-many-navigation-menu-items.util';
import { deleteManyNavigationMenuItems } from 'test/integration/metadata/suites/navigation-menu-item/utils/delete-many-navigation-menu-items.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { NavigationMenuItemType } from 'twenty-shared/types';

import { USER_WORKSPACE_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-user-workspaces.util';

describe('Navigation menu item visibility by id', () => {
  it('should return a personal item only to its owner and a workspace item to both members', async () => {
    const { data } = await createManyNavigationMenuItems({
      inputs: [
        {
          type: NavigationMenuItemType.FOLDER,
          name: 'My folder',
          userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JANE,
        },
        { type: NavigationMenuItemType.FOLDER, name: 'Workspace folder' },
      ],
      gqlFields: 'id',
    });

    const [personal, shared] = data.createManyNavigationMenuItems;
    const operation = {
      query: gql`
        query NavigationMenuItemsById($personalId: UUID!, $sharedId: UUID!) {
          personal: navigationMenuItem(id: $personalId) {
            id
          }
          shared: navigationMenuItem(id: $sharedId) {
            id
          }
        }
      `,
      variables: { personalId: personal.id, sharedId: shared.id },
    };

    try {
      const owner = await makeMetadataApiRequest(
        operation,
        APPLE_JANE_ADMIN_ACCESS_TOKEN,
      );
      const member = await makeMetadataApiRequest(
        operation,
        APPLE_JONY_MEMBER_ACCESS_TOKEN,
      );

      expect(owner.body.errors).toBeUndefined();
      expect(owner.body.data).toEqual({ personal, shared });
      expect(member.body.errors).toBeUndefined();
      expect(member.body.data).toEqual({ personal: null, shared });
    } finally {
      await deleteManyNavigationMenuItems({ ids: [personal.id, shared.id] });
    }
  });
});
