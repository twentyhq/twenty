import gql from 'graphql-tag';
import { createManyNavigationMenuItems } from 'test/integration/metadata/suites/navigation-menu-item/utils/create-many-navigation-menu-items.util';
import { deleteManyNavigationMenuItems } from 'test/integration/metadata/suites/navigation-menu-item/utils/delete-many-navigation-menu-items.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { NavigationMenuItemType } from 'twenty-shared/types';

import { USER_WORKSPACE_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-user-workspaces.util';

const findItemById = async ({ id, token }: { id: string; token: string }) => {
  const { body } = await makeMetadataApiRequest(
    {
      query: gql`
        query NavigationMenuItemById($id: UUID!) {
          navigationMenuItem(id: $id) {
            id
          }
        }
      `,
      variables: { id },
    },
    token,
  );

  expect(body.errors).toBeUndefined();

  return body.data.navigationMenuItem;
};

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
    const ownerToken = APPLE_JANE_ADMIN_ACCESS_TOKEN;
    const memberToken = APPLE_JONY_MEMBER_ACCESS_TOKEN;

    try {
      expect(
        await findItemById({ id: personal.id, token: ownerToken }),
      ).toEqual(personal);
      expect(
        await findItemById({ id: personal.id, token: memberToken }),
      ).toBeNull();

      for (const token of [ownerToken, memberToken]) {
        expect(await findItemById({ id: shared.id, token })).toEqual(shared);
      }
    } finally {
      await deleteManyNavigationMenuItems({ ids: [personal.id, shared.id] });
    }
  });
});
